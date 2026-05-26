import {
  type GenerateGraphqlDslTestCodeInput,
  type GenerateGraphqlDslTestCodeOutput,
  generateGraphqlDslTestCodeInputSchema
} from "../schemas/generateGraphqlDslTestCode.js";

function getMockValue(name: string, type: string): string {
  const lowerName = name.toLowerCase();
  const lowerType = type.toLowerCase();

  if (lowerType.includes("int") || lowerType.includes("long")) {
    return "10";
  }
  if (lowerType.includes("float") || lowerType.includes("double") || lowerType.includes("bigdecimal")) {
    return "100.00";
  }
  if (lowerType.includes("boolean")) {
    return "true";
  }
  if (lowerType.includes("id")) {
    return `"gid://shopify/Customer/1"`;
  }
  if (lowerName.includes("cursor") || lowerName.includes("after")) {
    return `"eyJjcmVhdGVkX2F0IjoiMjAyNi0wNS0yNSAxNTowMDowMCJ9"`;
  }
  return `"test_${name}"`;
}

function buildSpockMethod(plan: {
  operationType: "QUERY" | "MUTATION";
  rootField: string;
  serviceVerb: string;
  serviceNoun: string;
  variables: { name: string; type: string; required: boolean }[];
  selectionTree: { fields: string[] };
  isConnection: boolean;
}): string {
  const methodName = `build ${plan.rootField} query using dsl connection helper`;
  const normalizedMethodName = methodName.replace(/[^a-zA-Z0-9\s]/g, "");

  // Generate mock parameters map
  const mockParamsList: string[] = [];
  if (plan.isConnection) {
    mockParamsList.push(`                        first: 10`);
    mockParamsList.push(`                        after: null`);
  }
  plan.variables.forEach((v) => {
    // Avoid duplicate pagination params
    if (plan.isConnection && (v.name === "first" || v.name === "after")) {
      return;
    }
    const val = getMockValue(v.name, v.type);
    mockParamsList.push(`                        ${v.name}: ${val}`);
  });
  const mockParams = mockParamsList.length
    ? `\n${mockParamsList.join(",\n")}\n                `
    : "";

  const assertions: string[] = [];
  const queryVarCheck = plan.operationType.toLowerCase();
  assertions.push(`        result.query`);
  assertions.push(`        result.variables`);

  // Verify variable declarations in the GraphQL header signature
  if (plan.isConnection) {
    assertions.push(`        normalize(result.query).contains("(\$first: Int!, \$after: String)")`);
    assertions.push(`        normalize(result.query).contains("${plan.rootField}(first: \$first, after: \$after)")`);
    assertions.push(`        normalize(result.query).contains("edges { node {")`);
  } else {
    const headerVars = plan.variables.map((v) => `\$${v.name}: ${v.type}${v.required ? "!" : ""}`).join(", ");
    if (headerVars) {
      assertions.push(`        normalize(result.query).contains("(${headerVars})")`);
    }
    const args = plan.variables.map((v) => `${v.name}: \$${v.name}`).join(", ");
    if (args) {
      assertions.push(`        normalize(result.query).contains("${plan.rootField}(${args})")`);
    } else {
      assertions.push(`        normalize(result.query).contains("${plan.rootField}")`);
    }
  }

  // Verify selection fields are present in compiled query
  plan.selectionTree.fields.forEach((f) => {
    assertions.push(`        normalize(result.query).contains("${f}")`);
  });

  return `    def "${normalizedMethodName}"() {
        when:
        Map result = ec.service.sync()
                .name("build#${plan.serviceNoun}")
                .parameters([${mockParams}])
                .call()

        then:
${assertions.join("\n")}
    }`;
}

export function generateGraphqlDslTestCode(raw: unknown): GenerateGraphqlDslTestCodeOutput {
  const parsed = generateGraphqlDslTestCodeInputSchema.safeParse(raw);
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
    testCode: buildSpockMethod(plan),
    warnings: [],
    errors: []
  };
}
