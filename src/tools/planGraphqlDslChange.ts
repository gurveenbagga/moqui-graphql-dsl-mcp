import {
  type PlanGraphqlDslChangeOutput,
  planGraphqlDslChangeInputSchema
} from "../schemas/planGraphqlDslChange.js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { resolveTargetRepoPath, isWithinRepo } from "../core/paths.js";

export function planGraphqlDslChange(raw: unknown): PlanGraphqlDslChangeOutput {
  const parsed = planGraphqlDslChangeInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      warnings: [],
      errors: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
    };
  }

  const input = parsed.data;
  const repoPath = resolveTargetRepoPath(input.targetRepoPath);
  const absolutePath = resolve(repoPath, input.targetFilePath);
  if (!isWithinRepo(repoPath, absolutePath)) {
    return {
      status: "error",
      warnings: [],
      errors: [`targetFilePath resolves outside target repo: ${absolutePath}`]
    };
  }

  let fileText = "";
  try {
    fileText = readFileSync(absolutePath, "utf8");
  } catch (e) {
    return {
      status: "error",
      warnings: [],
      errors: [`Cannot read target file: ${absolutePath}`, String(e)]
    };
  }

  const lowerIntent = input.intent.toLowerCase();
  
  const operationType = input.operationType ?? (
    lowerIntent.includes("mutation") || 
    /create|update|delete|set|add|remove|stage|publish|cancel/.test(lowerIntent)
      ? "MUTATION"
      : "QUERY"
  );

  function extractRootField(intent: string): string {
    const words = intent.split(/[^a-zA-Z0-9]/).filter(w => w.length > 0);
    const stopWords = new Set([
      "fetch", "get", "query", "find", "retrieve", "list", "mutation", 
      "create", "update", "delete", "set", "add", "remove", "stage", 
      "publish", "cancel", "a", "an", "the", "with", "for", "of", "on", "in", "to", "run"
    ]);
    const contentWords = words.filter(w => !stopWords.has(w.toLowerCase()));
    const noun = contentWords.length > 0 ? contentWords[0] : "orders";

    const verbs = ["create", "update", "delete", "set", "add", "remove", "stage", "publish", "cancel"];
    const foundVerb = verbs.find(v => lowerIntent.includes(v));
    if (foundVerb) {
      const capitalizedVerb = foundVerb.charAt(0).toUpperCase() + foundVerb.slice(1);
      if (!noun.toLowerCase().includes(foundVerb)) {
        return `${noun}${capitalizedVerb}`;
      }
    }
    return noun;
  }

  const rootField = input.rootField ?? extractRootField(input.intent);
  
  const isConnection = input.isConnection !== undefined
    ? input.isConnection
    : (rootField.endsWith("s") && !rootField.endsWith("ss")) ||
      /connection|edges|node|pageinfo|list|all|paginate|pagination/.test(lowerIntent);

  const fields = input.selectionHint?.length ? input.selectionHint : ["id", "name"];
  const serviceNoun =
    input.serviceNoun ?? `${rootField.charAt(0).toUpperCase()}${rootField.slice(1)}GraphqlDsl`;
  const serviceSignature = `<service verb="${input.serviceVerb}" noun="${serviceNoun}">`;
  const existsInFile = fileText.includes(serviceSignature);
  const requestedMode = input.insertMode;
  const resolvedMode = requestedMode === "auto" ? (existsInFile ? "update_service" : "create_service") : requestedMode;
  
  const variables = isConnection
    ? [
        { name: "first", type: "Integer", required: true },
        { name: "after", type: "String", required: false }
      ]
    : [];

  return {
    status: "ok",
    plan: {
      operationType,
      rootField,
      serviceVerb: input.serviceVerb,
      serviceNoun,
      variables,
      selectionTree: { fields },
      policyRequirements: [
        ...(operationType === "MUTATION" ? ["idempotency_review_required"] : []),
        `change_mode=${resolvedMode}`
      ],
      isConnection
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
        description: `Verify field names, argument names, and API behavior for the planned rootField '${rootField}' before generating any code.`
      },
      {
        step: 3,
        server: "shopify-dev-mcp",
        tool: "validate_graphql_codeblocks",
        description: "Validate the final generated GraphQL operation against Shopify's live schema. Pass shopifyValidated: true to apply_graphql_dsl_service_change only after this passes."
      }
    ],
    warnings: existsInFile ? [`Service already exists in target file; planned mode: ${resolvedMode}`] : [],
    errors: []
  };
}
