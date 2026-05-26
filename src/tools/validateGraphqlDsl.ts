import {
  type ValidateGraphqlDslOutput,
  validateGraphqlDslInputSchema
} from "../schemas/validateGraphqlDsl.js";
import { getPolicy } from "../core/policy.js";

function normalizeGraphql(graphql: string): string {
  return graphql.replace(/\s+/g, " ").trim();
}

export function validateGraphqlDsl(raw: unknown): ValidateGraphqlDslOutput {
  const parsed = validateGraphqlDslInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "failed",
      schemaValidation: { performed: false, provider: "none" },
      issues: parsed.error.issues.map((i) => ({
        code: "INPUT_VALIDATION_ERROR",
        message: i.message,
        path: i.path.join("."),
        severity: "error" as const
      }))
    };
  }

  const input = parsed.data;
  const policy = getPolicy();
  const issues: ValidateGraphqlDslOutput["issues"] = [];
  const normalized = normalizeGraphql(input.graphql);

  // 1. Naming Suffix check
  if (policy.naming?.enforceNounSuffix) {
    const opMatch = normalized.match(/^\s*(query|mutation)\s+(\w+)/i);
    if (opMatch) {
      const opName = opMatch[2];
      const suffix = policy.naming.enforceNounSuffix;
      if (!opName.endsWith(suffix)) {
        issues.push({
          code: "INVALID_SERVICE_NOUN_SUFFIX",
          message: `Operation name "${opName}" does not end with mandated Moqui suffix "${suffix}".`,
          path: "operationName",
          severity: "warning",
          suggestion: `Add suffix "${suffix}" to your service noun or operation name.`
        });
      }
    }
  }

  // 2. Connection-specific checks
  const isConnectionQuery =
    (input.rootField.endsWith("s") && !input.rootField.endsWith("ss")) ||
    normalized.includes("edges") ||
    normalized.includes("node");

  if (isConnectionQuery) {
    // 2.A Max Page Limit check (literal)
    if (policy.connections?.maxPageLimit) {
      const limit = policy.connections.maxPageLimit;
      const literalMatches = normalized.matchAll(/first\s*:\s*(\d+)/g);
      for (const match of literalMatches) {
        const val = parseInt(match[1], 10);
        if (val > limit) {
          issues.push({
            code: "PAGINATION_LIMIT_EXCEEDED",
            message: `Requested pagination size of ${val} exceeds the maximum allowed policy limit of ${limit}.`,
            path: "first",
            severity: "error",
            suggestion: `Reduce the "first" argument value to be <= ${limit}.`
          });
        }
      }

      // 2.B Max Page Limit check (variable sample)
      if (input.variablesSample) {
        const varMatches = normalized.matchAll(/first\s*:\s*\$(\w+)/g);
        for (const match of varMatches) {
          const varName = match[1];
          const varVal = input.variablesSample[varName];
          if (typeof varVal === "number" && varVal > limit) {
            issues.push({
              code: "PAGINATION_LIMIT_EXCEEDED",
              message: `Variable "$${varName}" has value ${varVal} which exceeds maximum allowed policy limit of ${limit}.`,
              path: varName,
              severity: "error",
              suggestion: `Pass a value <= ${limit} for the variable "$${varName}".`
            });
          }
        }
      }
    }

    // 2.C PageInfo Selection check
    if (policy.connections?.enforcePageInfo) {
      if (!normalized.toLowerCase().includes("pageinfo")) {
        issues.push({
          code: "MISSING_PAGE_INFO",
          message: "Enforced 'pageInfo' block selection is missing in connection query fields.",
          path: input.rootField,
          severity: "warning",
          suggestion: "Include 'pageInfo { hasNextPage endCursor }' in connection query fields."
        });
      }
    }
  }

  // 3. Mutation-specific checks
  if (input.operationType === "MUTATION") {
    // 3.A Mandatory userErrors check
    if (policy.mutations?.alwaysIncludeUserErrors) {
      if (!normalized.includes("userErrors")) {
        issues.push({
          code: "MISSING_USER_ERRORS",
          message: "Mandatory 'userErrors' block selection is missing in mutation return projection.",
          path: input.rootField,
          severity: "warning",
          suggestion: "Include 'userErrors { field message }' in the mutation selection."
        });
      }
    }

    // 3.B Mandatory id on Create mutation check
    if (policy.mutations?.alwaysIncludeIdOnCreate && input.rootField.endsWith("Create")) {
      const match = normalized.match(new RegExp(`${input.rootField}\\s*\\([^)]*\\)\\s*\\{([^}]+)\\}`));
      if (match) {
        const selectionSet = match[1];
        if (!selectionSet.includes("id")) {
          issues.push({
            code: "MISSING_ID_ON_CREATE",
            message: `Mandatory 'id' field is missing from return projection of creation mutation "${input.rootField}".`,
            path: input.rootField,
            severity: "error",
            suggestion: "Include 'id' in your mutation return selection fields."
          });
        }
      }
    }
  }

  // 4. Idempotency Check
  const mustHaveIdempotent = input.policyContext?.idempotencyRequired ?? false;
  if (mustHaveIdempotent && !/@idempotent\s*\(\s*key\s*:\s*\$?\w+\s*\)/.test(normalized)) {
    issues.push({
      code: "MISSING_IDEMPOTENT_DIRECTIVE",
      message: "Expected @idempotent(key: ...) directive is missing for this mutation/version policy.",
      path: input.rootField,
      severity: "error",
      suggestion: "Add builder.rootDirective(builder.dir(\"idempotent\", [key: builder.varRef(\"idempotencyKey\")]))"
    });
  }

  return {
    status: issues.some((i) => i.severity === "error") ? "failed" : "passed",
    schemaValidation: { performed: true, provider: "local" },
    issues,
    normalizedGraphql: normalized
  };
}
