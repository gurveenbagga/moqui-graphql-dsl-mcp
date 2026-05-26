import {
  type GenerateGraphqlDslInput,
  type GenerateGraphqlDslOutput,
  generateGraphqlDslInputSchema
} from "../schemas/generateGraphqlDsl.js";
import { defaults } from "../core/policy.js";

function buildServiceName(taskName: string): string {
  return `build#${taskName}Dsl`;
}

function buildExpectedGraphql(input: GenerateGraphqlDslInput, requireIdempotent: boolean): string {
  const op = input.operationType.toLowerCase();
  const argVars = input.inputs?.argVars ?? [];
  const variables = input.inputs?.variables ?? [];
  const allVars = [
    ...argVars.map((v) => ({ name: v.varName, type: v.type, nonNull: v.nonNull })),
    ...variables.map((v) => ({ name: v.name, type: v.type, nonNull: v.nonNull }))
  ];
  const varSignature = allVars.length
    ? `(${allVars.map((v) => `$${v.name}: ${v.type}${v.nonNull ? "!" : ""}`).join(", ")})`
    : "";

  const fieldArgs = argVars.length ? `(${argVars.map((v) => `${v.argName}: $${v.varName}`).join(", ")})` : "";
  const literalArgs = input.inputs?.argLiterals
    ? Object.entries(input.inputs.argLiterals).map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
    : [];
  const mergedArgs =
    literalArgs.length && fieldArgs
      ? `(${fieldArgs.slice(1, -1)}, ${literalArgs.join(", ")})`
      : literalArgs.length
      ? `(${literalArgs.join(", ")})`
      : fieldArgs;
  const idempotentPart = requireIdempotent || input.idempotencyRequired ? " @idempotent(key: $idempotencyKey)" : "";
  const fields = input.inputs?.selectionFields?.length ? input.inputs.selectionFields : input.selectionHint?.length ? input.selectionHint : ["id"];

  return `${op} ${input.taskName}${varSignature} {\\n  ${input.rootField}${mergedArgs}${idempotentPart} {\\n    ${fields.join(
    "\\n    "
  )}\\n  }\\n}`;
}

function buildDsl(input: GenerateGraphqlDslInput, requireIdempotent: boolean): string {
  const lines: string[] = [];
  lines.push(`def builder = GraphqlFacade.root("${input.rootField}")`);
  lines.push(`    .operation("${input.operationType}")`);
  lines.push(`    .name("${input.taskName}")`);

  (input.inputs?.argVars ?? []).forEach((v) => {
    const value = v.value === undefined ? "null" : JSON.stringify(v.value);
    lines.push(`    .argVar("${v.argName}", "${v.varName}", "${v.type}", ${Boolean(v.nonNull)}, ${value})`);
  });
  Object.entries(input.inputs?.argLiterals ?? {}).forEach(([k, v]) => {
    lines.push(`    .argLiteral("${k}", ${JSON.stringify(v)})`);
  });
  (input.inputs?.variables ?? []).forEach((v) => {
    const name = v.name;
    const value = v.value === undefined ? "null" : JSON.stringify(v.value);
    lines.push(`    .variable("${name}", "${v.type}", ${Boolean(v.nonNull)}, ${value})`);
  });
  if (requireIdempotent || input.idempotencyRequired) {
    lines.push(`builder.rootDirective(builder.dir("idempotent", [key: builder.varRef("idempotencyKey")]))`);
  }

  const fields = input.inputs?.selectionFields?.length ? input.inputs.selectionFields : input.selectionHint?.length ? input.selectionHint : ["id"];
  lines.push("");
  lines.push("def result = builder.select {");
  fields.forEach((f) => lines.push(`    field("${f}")`));
  if (input.operationType === "MUTATION") {
    lines.push('    field("userErrors") { field("field", "message") }');
  }
  lines.push("}.build()");
  return lines.join("\n");
}

export function generateGraphqlDsl(raw: unknown): GenerateGraphqlDslOutput {
  const parsed = generateGraphqlDslInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      appliedPolicies: [],
      warnings: [],
      errors: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
    };
  }

  const input = parsed.data;
  const policyDefaults = defaults();
  const policyRequires = false;

  return {
    status: "ok",
    serviceName: buildServiceName(input.taskName),
    dslSnippet: buildDsl(input, policyRequires),
    expectedGraphql: buildExpectedGraphql(input, policyRequires),
    expectedVariablesSchema: {},
    appliedPolicies: [
      {
        name: "defaults",
        source: "shopify_admin_policy.json",
        effect: `enforceVariables=${policyDefaults.enforceVariables}`
      }
    ],
    warnings: [],
    errors: []
  };
}
