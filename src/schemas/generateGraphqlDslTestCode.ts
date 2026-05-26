import { z } from "zod";

export const generateGraphqlDslTestCodeInputSchema = z.object({
  plan: z.object({
    operationType: z.enum(["QUERY", "MUTATION"]),
    rootField: z.string().min(1),
    serviceVerb: z.string().min(1),
    serviceNoun: z.string().min(1),
    variables: z.array(z.object({ name: z.string(), type: z.string(), required: z.boolean() })),
    selectionTree: z.object({ fields: z.array(z.string()) }),
    policyRequirements: z.array(z.string()).optional(),
    isConnection: z.boolean()
  }),
  format: z.literal("groovy").default("groovy")
});

export const generateGraphqlDslTestCodeOutputSchema = z.object({
  status: z.enum(["ok", "error"]),
  testCode: z.string().optional(),
  warnings: z.array(z.string()),
  errors: z.array(z.string())
});

export type GenerateGraphqlDslTestCodeInput = z.infer<typeof generateGraphqlDslTestCodeInputSchema>;
export type GenerateGraphqlDslTestCodeOutput = z.infer<typeof generateGraphqlDslTestCodeOutputSchema>;
