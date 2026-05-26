import { z } from "zod";

export const applyGraphqlDslTestChangeInputSchema = z.object({
  targetRepoPath: z.string().min(1).optional(),
  targetFilePath: z.string().min(1),
  testCode: z.string().min(1)
});

export const applyGraphqlDslTestChangeOutputSchema = z.object({
  status: z.enum(["ok", "error"]),
  changedFiles: z.array(
    z.object({
      path: z.string(),
      changeType: z.enum(["updated"]),
      testClassName: z.string().optional()
    })
  ),
  diffSummary: z.string().optional(),
  errors: z.array(z.string())
});

export type ApplyGraphqlDslTestChangeInput = z.infer<typeof applyGraphqlDslTestChangeInputSchema>;
export type ApplyGraphqlDslTestChangeOutput = z.infer<typeof applyGraphqlDslTestChangeOutputSchema>;
