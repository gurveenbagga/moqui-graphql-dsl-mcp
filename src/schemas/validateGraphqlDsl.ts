import { z } from "zod";

export const validateGraphqlDslInputSchema = z.object({
  api: z.literal("admin"),
  apiVersion: z.string().min(1),
  operationType: z.enum(["QUERY", "MUTATION"]),
  rootField: z.string().min(1),
  graphql: z.string().min(1),
  variablesSample: z.record(z.unknown()).optional(),
  policyContext: z
    .object({
      idempotencyRequired: z.boolean().optional()
    })
    .optional()
});

export const validateGraphqlDslOutputSchema = z.object({
  status: z.enum(["passed", "failed"]),
  schemaValidation: z.object({
    performed: z.boolean(),
    provider: z.enum(["shopify-mcp", "local", "none"])
  }),
  issues: z.array(
    z.object({
      code: z.string(),
      message: z.string(),
      path: z.string().optional(),
      severity: z.enum(["error", "warning"]),
      suggestion: z.string().optional()
    })
  ),
  normalizedGraphql: z.string().optional()
});

export type ValidateGraphqlDslInput = z.infer<typeof validateGraphqlDslInputSchema>;
export type ValidateGraphqlDslOutput = z.infer<typeof validateGraphqlDslOutputSchema>;
