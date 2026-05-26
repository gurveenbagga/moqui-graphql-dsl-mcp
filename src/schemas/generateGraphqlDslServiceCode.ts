import { z } from "zod";

export const generateGraphqlDslServiceCodeInputSchema = z.object({
  plan: z.object({
    operationType: z.enum(["QUERY", "MUTATION"]),
    rootField: z.string().min(1),
    serviceVerb: z.string().min(1),
    serviceNoun: z.string().min(1),
    variables: z.array(z.object({ name: z.string(), type: z.string(), required: z.boolean() })),
    selectionTree: z.object({ fields: z.array(z.string()) }),
    policyRequirements: z.array(z.string()),
    isConnection: z.boolean().optional()
  }),
  format: z.literal("service_xml").default("service_xml")
});

export const generateGraphqlDslServiceCodeOutputSchema = z.object({
  status: z.enum(["ok", "error"]),
  serviceName: z.string().optional(),
  serviceXml: z.string().optional(),
  expectedQueryShape: z.record(z.unknown()).optional(),
  mandatoryNextSteps: z.array(z.object({
    step: z.number(),
    server: z.string(),
    tool: z.string(),
    description: z.string()
  })).optional(),
  warnings: z.array(z.string()),
  errors: z.array(z.string())
});

export type GenerateGraphqlDslServiceCodeInput = z.infer<typeof generateGraphqlDslServiceCodeInputSchema>;
export type GenerateGraphqlDslServiceCodeOutput = z.infer<typeof generateGraphqlDslServiceCodeOutputSchema>;

