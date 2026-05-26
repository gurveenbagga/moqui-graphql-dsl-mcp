import { describe, expect, it } from "vitest";
import { generateGraphqlDsl } from "../src/tools/generateGraphqlDsl.js";
import { validateGraphqlDsl } from "../src/tools/validateGraphqlDsl.js";
import { planGraphqlDslChange } from "../src/tools/planGraphqlDslChange.js";
import { generateGraphqlDslServiceCode } from "../src/tools/generateGraphqlDslServiceCode.js";
import { generateGraphqlDslTestCode } from "../src/tools/generateGraphqlDslTestCode.js";
import { applyGraphqlDslTestChange } from "../src/tools/applyGraphqlDslTestChange.js";
import { applyGraphqlDslServiceChange } from "../src/tools/applyGraphqlDslServiceChange.js";
import { join, resolve } from "node:path";

const testRepoPath = resolve(process.cwd());

describe("MCP tool smoke", () => {
  it("generates and validates idempotent inventory mutation", () => {
    const generated = generateGraphqlDsl({
      api: "admin",
      apiVersion: "2026-04",
      taskName: "InventorySetQuantitiesIdempotent",
      intent: "Set inventory quantities with idempotency",
      operationType: "MUTATION",
      rootField: "inventorySetQuantities",
      idempotencyRequired: true
    });

    expect(generated.status).toBe("ok");
    expect(generated.expectedGraphql).toContain("@idempotent");

    const validated = validateGraphqlDsl({
      api: "admin",
      apiVersion: "2026-04",
      operationType: "MUTATION",
      rootField: "inventorySetQuantities",
      graphql: generated.expectedGraphql ?? "",
      policyContext: { idempotencyRequired: true }
    });

    expect(validated.status).toBe("passed");
  });

  it("plans generic connection resource and generates correct connection XML", () => {
    // 1. Plan for generic "products" connection
    const planResult = planGraphqlDslChange({
      targetRepoPath: testRepoPath,
      targetFilePath: "test/fixtures/DummyServices.xml",
      intent: "Fetch products connection with title and handle",
      selectionHint: ["id", "title", "handle"]
    });

    expect(planResult.status).toBe("ok");
    const plan = planResult.plan;
    expect(plan).toBeDefined();
    expect(plan?.rootField).toBe("products");
    expect(plan?.isConnection).toBe(true);
    expect(plan?.operationType).toBe("QUERY");
    expect(plan?.variables).toEqual([
      { name: "first", type: "Integer", required: true },
      { name: "after", type: "String", required: false }
    ]);

    // 2. Generate service XML for connection plan
    const serviceCodeResult = generateGraphqlDslServiceCode({
      plan: {
        operationType: "QUERY",
        rootField: plan!.rootField,
        serviceVerb: "get",
        serviceNoun: "ProductsGraphqlDsl",
        variables: plan!.variables,
        selectionTree: plan!.selectionTree,
        policyRequirements: plan!.policyRequirements,
        isConnection: plan!.isConnection
      }
    });

    expect(serviceCodeResult.status).toBe("ok");
    expect(serviceCodeResult.serviceXml).toContain('.connection([first: first as int, after: after])');
    expect(serviceCodeResult.serviceXml).toContain('<parameter name="first" type="Integer" required="true"/>');
    expect(serviceCodeResult.serviceXml).toContain('<parameter name="after"/>');
  });

  it("plans generic non-connection resource and generates correct select XML", () => {
    // 1. Plan for generic "customerCreate" mutation
    const planResult = planGraphqlDslChange({
      targetRepoPath: testRepoPath,
      targetFilePath: "test/fixtures/DummyServices.xml",
      intent: "Create a customer with name and email",
      selectionHint: ["id", "name"]
    });

    expect(planResult.status).toBe("ok");
    const plan = planResult.plan;
    expect(plan).toBeDefined();
    expect(plan?.rootField).toBe("customerCreate");
    expect(plan?.isConnection).toBe(false);
    expect(plan?.operationType).toBe("MUTATION");
    expect(plan?.variables).toEqual([]);

    // 2. Generate service XML for non-connection plan
    const serviceCodeResult = generateGraphqlDslServiceCode({
      plan: {
        operationType: "MUTATION",
        rootField: plan!.rootField,
        serviceVerb: "create",
        serviceNoun: "CustomerGraphqlDsl",
        variables: plan!.variables,
        selectionTree: plan!.selectionTree,
        policyRequirements: plan!.policyRequirements,
        isConnection: plan!.isConnection
      }
    });

    expect(serviceCodeResult.status).toBe("ok");
    expect(serviceCodeResult.serviceXml).toContain('.select {');
    expect(serviceCodeResult.serviceXml).not.toContain('.connection');
    expect(serviceCodeResult.serviceXml).not.toContain('<parameter name="first"');
  });

  it("generates Spock unit test script and appends it safely", async () => {
    // 1. Generate Spock test method
    const testGenResult = generateGraphqlDslTestCode({
      plan: {
        operationType: "QUERY",
        rootField: "products",
        serviceVerb: "get",
        serviceNoun: "ProductsGraphqlDsl",
        variables: [
          { name: "first", type: "Integer", required: true },
          { name: "after", type: "String", required: false }
        ],
        selectionTree: { fields: ["id", "title"] },
        policyRequirements: [],
        isConnection: true
      }
    });

    expect(testGenResult.status).toBe("ok");
    expect(testGenResult.testCode).toBeDefined();
    expect(testGenResult.testCode).toContain('def "build products query using dsl connection helper"()');
    expect(testGenResult.testCode).toContain('first: 10');
    expect(testGenResult.testCode).toContain('normalize(result.query).contains("products(first: $first, after: $after)")');
    expect(testGenResult.testCode).toContain('normalize(result.query).contains("title")');

    // 2. Inject Spock test method into dummy fixture file
    const applyResult = await applyGraphqlDslTestChange({
      targetRepoPath: testRepoPath,
      targetFilePath: "test/fixtures/DummyTests.groovy",
      testCode: testGenResult.testCode!
    });

    expect(applyResult.status).toBe("ok");
    expect(applyResult.changedFiles[0].changeType).toBe("updated");
  });

  it("validates dynamic policy rules (naming, connection limits, userErrors, etc.)", () => {
    // Test 1: Noun suffix warning
    const invalidNaming = validateGraphqlDsl({
      api: "admin",
      apiVersion: "2026-04",
      operationType: "QUERY",
      rootField: "products",
      graphql: "query GetProducts { products { edges { node { id } } } }"
    });
    expect(invalidNaming.issues.some(i => i.code === "INVALID_SERVICE_NOUN_SUFFIX")).toBe(true);

    // Test 2: Connection page limit exceeded (literal)
    const invalidLimit = validateGraphqlDsl({
      api: "admin",
      apiVersion: "2026-04",
      operationType: "QUERY",
      rootField: "products",
      graphql: "query GetProductsGraphqlDsl { products(first: 300) { edges { node { id } } } }"
    });
    expect(invalidLimit.status).toBe("failed");
    expect(invalidLimit.issues.some(i => i.code === "PAGINATION_LIMIT_EXCEEDED")).toBe(true);

    // Test 3: Connection page limit exceeded (variable sample)
    const invalidVarLimit = validateGraphqlDsl({
      api: "admin",
      apiVersion: "2026-04",
      operationType: "QUERY",
      rootField: "products",
      graphql: "query GetProductsGraphqlDsl($first: Int!) { products(first: $first) { edges { node { id } } } }",
      variablesSample: { first: 500 }
    });
    expect(invalidVarLimit.status).toBe("failed");
    expect(invalidVarLimit.issues.some(i => i.code === "PAGINATION_LIMIT_EXCEEDED")).toBe(true);

    // Test 4: Missing pageInfo warning
    const missingPageInfo = validateGraphqlDsl({
      api: "admin",
      apiVersion: "2026-04",
      operationType: "QUERY",
      rootField: "products",
      graphql: "query GetProductsGraphqlDsl { products { edges { node { id } } } }"
    });
    expect(missingPageInfo.issues.some(i => i.code === "MISSING_PAGE_INFO")).toBe(true);

    // Test 5: Missing userErrors warning in mutation
    const missingUserErrors = validateGraphqlDsl({
      api: "admin",
      apiVersion: "2026-04",
      operationType: "MUTATION",
      rootField: "customerCreate",
      graphql: "mutation CustomerCreateGraphqlDsl { customerCreate(input: $input) { customer { id } } }"
    });
    expect(missingUserErrors.issues.some(i => i.code === "MISSING_USER_ERRORS")).toBe(true);

    // Test 6: Missing id on Create mutation error
    const missingIdOnCreate = validateGraphqlDsl({
      api: "admin",
      apiVersion: "2026-04",
      operationType: "MUTATION",
      rootField: "customerCreate",
      graphql: "mutation CustomerCreateGraphqlDsl { customerCreate(input: $input) { userErrors { field message } } }"
    });
    expect(missingIdOnCreate.status).toBe("failed");
    expect(missingIdOnCreate.issues.some(i => i.code === "MISSING_ID_ON_CREATE")).toBe(true);

    // Test 7: Valid query and mutation passing policy checks
    const validQuery = validateGraphqlDsl({
      api: "admin",
      apiVersion: "2026-04",
      operationType: "QUERY",
      rootField: "products",
      graphql: "query GetProductsGraphqlDsl { products { edges { node { id } } pageInfo { hasNextPage } } }"
    });
    expect(validQuery.status).toBe("passed");
  });

  it("plan_graphql_dsl_change always returns mandatoryNextSteps with 3 shopify-dev-mcp steps", () => {
    const result = planGraphqlDslChange({
      targetRepoPath: testRepoPath,
      targetFilePath: "test/fixtures/DummyServices.xml",
      intent: "Get product by id",
      rootField: "product",
      operationType: "QUERY"
    });

    expect(result.status).toBe("ok");
    expect(result.mandatoryNextSteps).toBeDefined();
    expect(result.mandatoryNextSteps).toHaveLength(3);
    expect(result.mandatoryNextSteps![0].server).toBe("shopify-dev-mcp");
    expect(result.mandatoryNextSteps![0].tool).toBe("learn_shopify_api");
    expect(result.mandatoryNextSteps![1].tool).toBe("search_docs_chunks");
    expect(result.mandatoryNextSteps![2].tool).toBe("validate_graphql_codeblocks");
  });

  it("generate_graphql_dsl_service_code always returns mandatoryNextSteps with 3 shopify-dev-mcp steps", () => {
    const result = generateGraphqlDslServiceCode({
      plan: {
        operationType: "QUERY",
        rootField: "product",
        serviceVerb: "build",
        serviceNoun: "ProductGraphqlDsl",
        variables: [{ name: "id", type: "String", required: true }],
        selectionTree: { fields: ["id", "title"] },
        policyRequirements: [],
        isConnection: false
      }
    });

    expect(result.status).toBe("ok");
    expect(result.mandatoryNextSteps).toBeDefined();
    expect(result.mandatoryNextSteps).toHaveLength(3);
    expect(result.mandatoryNextSteps![0].server).toBe("shopify-dev-mcp");
    expect(result.mandatoryNextSteps![2].tool).toBe("validate_graphql_codeblocks");
  });

  it("apply_graphql_dsl_service_change warns but succeeds when shopifyValidated is false", async () => {
    const result = await applyGraphqlDslServiceChange({
      targetRepoPath: testRepoPath,
      targetFilePath: "test/fixtures/DummyServices.xml",
      serviceXml: `<service verb="build" noun="TestGraphqlDsl">
        <in-parameters><parameter name="id" required="true"/></in-parameters>
        <out-parameters><parameter name="queryText"/><parameter name="variables" type="Map"/></out-parameters>
        <actions><script><![CDATA[
            import co.hotwax.shopify.graphql.GraphqlFacade
            def result = GraphqlFacade.root("product").operation("QUERY").name("TestGraphqlDsl").argVar("id","id","ID",true,id).select { field("id") field("title") }.build()
            queryText = result.query
            variables = result.variables
        ]]></script></actions>
    </service>`,
      shopifyValidated: false
    });

    expect(result.status).toBe("ok");
    expect(result.validationWarnings).toBeDefined();
    expect(result.validationWarnings![0]).toContain("SHOPIFY_VALIDATION_NOT_CONFIRMED");
    expect(result.changedFiles).toHaveLength(1);
  });

  it("apply_graphql_dsl_service_change succeeds when shopifyValidated is true", async () => {
    const result = await applyGraphqlDslServiceChange({
      targetRepoPath: testRepoPath,
      targetFilePath: "test/fixtures/DummyServices.xml",
      serviceXml: `<service verb="build" noun="ProductByIdValidatedGraphqlDsl">
        <in-parameters><parameter name="id" required="true"/></in-parameters>
        <out-parameters><parameter name="queryText"/><parameter name="variables" type="Map"/></out-parameters>
        <actions><script><![CDATA[
            import co.hotwax.shopify.graphql.GraphqlFacade
            def result = GraphqlFacade.root("product").operation("QUERY").name("ProductByIdValidatedGraphqlDsl").argVar("id","id","ID",true,id).select { field("id") field("title") }.build()
            queryText = result.query
            variables = result.variables
        ]]></script></actions>
    </service>`,
      shopifyValidated: true
    });

    expect(result.status).toBe("ok");
    expect(result.changedFiles[0].changeType).toBe("updated");
    // After a successful write, test generation steps must be signalled
    expect(result.mandatoryNextSteps).toBeDefined();
    expect(result.mandatoryNextSteps).toHaveLength(2);
    expect(result.mandatoryNextSteps![0].tool).toBe("generate_graphql_dsl_test_code");
    expect(result.mandatoryNextSteps![1].tool).toBe("apply_graphql_dsl_test_change");
  });
});
