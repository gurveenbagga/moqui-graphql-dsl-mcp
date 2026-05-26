import { z } from "zod";

export const generateGraphqlDslInputSchema = z.object({
  api: z.literal("admin"),
  apiVersion: z.string().min(1),
  taskName: z.string().min(1),
  intent: z.string().min(1),
  operationType: z.enum(["QUERY", "MUTATION"]),
  rootField: z.string().min(1),
  idempotencyRequired: z.boolean().optional(),
  constraints: z
    .object({
      enforceVariables: z.boolean().optional(),
      includeUserErrors: z.boolean().optional(),
      useConnectionHelpers: z.boolean().optional()
    })
    .optional(),
  inputs: z
    .object({
      businessParams: z.record(z.string()).optional(),
      argVars: z
        .array(
          z.object({
            argName: z.string(),
            varName: z.string(),
            type: z.string(),
            nonNull: z.boolean().optional(),
            value: z.unknown().optional()
          })
        )
        .optional(),
      argLiterals: z.record(z.unknown()).optional(),
      variables: z
        .array(
          z.object({
            name: z.string(),
            type: z.string(),
            nonNull: z.boolean().optional(),
            value: z.unknown().optional()
          })
        )
        .optional(),
      selectionFields: z.array(z.string()).optional()
    })
    .optional(),
  selectionHint: z.array(z.string()).optional(),
  outputTargets: z
    .object({
      serviceXml: z.string().optional(),
      testFile: z.string().optional()
    })
    .optional()
});

export const generateGraphqlDslOutputSchema = z.object({
  status: z.enum(["ok", "needs_input", "error"]),
  serviceName: z.string().optional(),
  dslSnippet: z.string().optional(),
  expectedGraphql: z.string().optional(),
  expectedVariablesSchema: z.record(z.string()).optional(),
  appliedPolicies: z.array(
    z.object({
      name: z.string(),
      source: z.string(),
      effect: z.string()
    })
  ),
  warnings: z.array(z.string()),
  errors: z.array(z.string())
});

export type GenerateGraphqlDslInput = z.infer<typeof generateGraphqlDslInputSchema>;
export type GenerateGraphqlDslOutput = z.infer<typeof generateGraphqlDslOutputSchema>;
