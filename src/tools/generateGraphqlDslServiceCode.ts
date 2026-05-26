import {
  type GenerateGraphqlDslServiceCodeOutput,
  generateGraphqlDslServiceCodeInputSchema
} from "../schemas/generateGraphqlDslServiceCode.js";

function buildServiceXml(plan: {
  serviceVerb: string;
  serviceNoun: string;
  operationType: "QUERY" | "MUTATION";
  rootField: string;
  selectionTree: { fields: string[] };
  isConnection?: boolean;
}): string {
  const isConnection = plan.isConnection !== undefined
    ? plan.isConnection
    : (plan.rootField.endsWith("s") && !plan.rootField.endsWith("ss"));

  const fields = plan.selectionTree.fields.map((f) => `                            field("${f}")`).join("\n");
  const connectionArgs =
    isConnection
      ? `\n                        .connection([first: first as int, after: after]) {\n${fields}\n                        }`
      : `\n                        .select {\n${fields}\n                        }`;
  const inParams =
    isConnection
      ? `\n            <parameter name="first" type="Integer" required="true"/>\n            <parameter name="after"/>`
      : "";
  return `<service verb="${plan.serviceVerb}" noun="${plan.serviceNoun}">
        <in-parameters>${inParams}
        </in-parameters>
        <out-parameters>
            <parameter name="query" type="String"/>
            <parameter name="variables" type="Map"/>
        </out-parameters>
        <actions>
            <script><![CDATA[
                import co.hotwax.shopify.graphql.GraphqlFacade

                def result = GraphqlFacade.root("${plan.rootField}")
                        .operation("${plan.operationType}")
                        .name("${plan.serviceNoun}")${connectionArgs}
                        .build()

                context.put("query", result.query)
                context.put("variables", result.variables)
            ]]></script>
        </actions>
    </service>`;
}

export function generateGraphqlDslServiceCode(raw: unknown): GenerateGraphqlDslServiceCodeOutput {
  const parsed = generateGraphqlDslServiceCodeInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      warnings: [],
      errors: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
    };
  }

  const { plan } = parsed.data;
  return {
    status: "ok",
    serviceName: `${plan.serviceVerb}#${plan.serviceNoun}`,
    serviceXml: buildServiceXml(plan),
    expectedQueryShape: {
      operationType: plan.operationType,
      rootField: plan.rootField,
      selectedFields: plan.selectionTree.fields
    },
    mandatoryNextSteps: [
      {
        step: 1,
        server: "shopify-dev-mcp",
        tool: "learn_shopify_api",
        description: "Initialize Shopify Admin API context (api: 'admin') to get a conversationId required for subsequent steps."
      },
      {
        step: 2,
        server: "shopify-dev-mcp",
        tool: "search_docs_chunks",
        description: `Verify field names, argument names, and API behavior for rootField '${plan.rootField}' are correct before writing to disk.`
      },
      {
        step: 3,
        server: "shopify-dev-mcp",
        tool: "validate_graphql_codeblocks",
        description: "Validate the generated GraphQL operation against Shopify's live schema. You MUST pass shopifyValidated: true to apply_graphql_dsl_service_change — the tool will reject the write otherwise."
      }
    ],
    warnings: [],
    errors: []
  };
}

