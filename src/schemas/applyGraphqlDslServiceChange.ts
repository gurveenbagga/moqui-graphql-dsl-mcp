import { z } from "zod";

export const applyGraphqlDslServiceChangeInputSchema = z.object({
  targetRepoPath: z.string().min(1).optional(),
  targetFilePath: z.string().min(1),
  serviceXml: z.string().min(1),
  insertMode: z.enum(["create_service", "update_service", "auto"]).default("auto"),
  serviceName: z.string().optional(),
  insertAfterService: z.string().optional(),
  shopifyValidated: z.boolean().default(false)
});

export const applyGraphqlDslServiceChangeOutputSchema = z.object({
  status: z.enum(["ok", "error"]),
  changedFiles: z.array(
    z.object({
      path: z.string(),
      changeType: z.enum(["created", "updated"]),
      serviceName: z.string().optional()
    })
  ),
  diffSummary: z.string().optional(),
  mandatoryNextSteps: z.array(z.object({
    step: z.number(),
    server: z.string(),
    tool: z.string(),
    description: z.string()
  })).optional(),
  validationWarnings: z.array(z.string()).optional(),
  errors: z.array(z.string())
});

export type ApplyGraphqlDslServiceChangeInput = z.infer<typeof applyGraphqlDslServiceChangeInputSchema>;
export type ApplyGraphqlDslServiceChangeOutput = z.infer<typeof applyGraphqlDslServiceChangeOutputSchema>;
