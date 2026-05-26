import { z } from "zod";

export const planGraphqlDslChangeInputSchema = z.object({
  targetRepoPath: z.string().min(1).optional(),
  targetFilePath: z.string().min(1),
  intent: z.string().min(1),
  serviceVerb: z.string().min(1).default("build"),
  serviceNoun: z.string().min(1).optional(),
  api: z.literal("admin").default("admin"),
  apiVersion: z.string().min(1).default("2026-01"),
  selectionHint: z.array(z.string().min(1)).optional(),
  sampleInputs: z.record(z.unknown()).optional(),
  insertMode: z.enum(["create_service", "update_service", "auto"]).default("auto"),
  insertAfterService: z.string().optional(),
  rootField: z.string().min(1).optional(),
  operationType: z.enum(["QUERY", "MUTATION"]).optional(),
  isConnection: z.boolean().optional()
});

export const mandatoryNextStepSchema = z.object({
  step: z.number(),
  server: z.string(),
  tool: z.string(),
  description: z.string()
});

export const planGraphqlDslChangeOutputSchema = z.object({
  status: z.enum(["ok", "error"]),
  plan: z
    .object({
      operationType: z.enum(["QUERY", "MUTATION"]),
      rootField: z.string(),
      serviceVerb: z.string(),
      serviceNoun: z.string(),
      variables: z.array(z.object({ name: z.string(), type: z.string(), required: z.boolean() })),
      selectionTree: z.object({ fields: z.array(z.string()) }),
      policyRequirements: z.array(z.string()),
      isConnection: z.boolean()
    })
    .optional(),
  mandatoryNextSteps: z.array(mandatoryNextStepSchema).optional(),
  warnings: z.array(z.string()),
  errors: z.array(z.string())
});

export type PlanGraphqlDslChangeInput = z.infer<typeof planGraphqlDslChangeInputSchema>;
export type PlanGraphqlDslChangeOutput = z.infer<typeof planGraphqlDslChangeOutputSchema>;
