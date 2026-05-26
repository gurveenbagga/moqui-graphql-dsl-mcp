import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  type ApplyGraphqlDslTestChangeOutput,
  applyGraphqlDslTestChangeInputSchema
} from "../schemas/applyGraphqlDslTestChange.js";
import { resolveTargetRepoPath, isWithinRepo } from "../core/paths.js";

export async function applyGraphqlDslTestChange(raw: unknown): Promise<ApplyGraphqlDslTestChangeOutput> {
  const parsed = applyGraphqlDslTestChangeInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      changedFiles: [],
      errors: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
    };
  }

  const input = parsed.data;
  const repoPath = resolveTargetRepoPath(input.targetRepoPath);
  const absolutePath = resolve(repoPath, input.targetFilePath);
  if (!isWithinRepo(repoPath, absolutePath)) {
    return {
      status: "error",
      changedFiles: [],
      errors: [`targetFilePath resolves outside target repo: ${absolutePath}`]
    };
  }

  let original = "";
  try {
    original = await readFile(absolutePath, "utf8");
  } catch (e) {
    return {
      status: "error",
      changedFiles: [],
      errors: [`Cannot read Spock test file: ${absolutePath}`, String(e)]
    };
  }

  const trimmed = original.trimEnd();
  const lastBraceIdx = trimmed.lastIndexOf("}");
  if (lastBraceIdx === -1) {
    return {
      status: "error",
      changedFiles: [],
      errors: [`Could not find closing class brace '}' in Spock test file: ${absolutePath}`]
    };
  }

  const beforeBrace = trimmed.slice(0, lastBraceIdx);
  const afterBrace = trimmed.slice(lastBraceIdx);

  const updated = `${beforeBrace.trimEnd()}\n\n${input.testCode}\n${afterBrace}\n`;
  await writeFile(absolutePath, updated, "utf8");

  // Try to extract class name for reporting
  const classMatch = original.match(/class\s+(\w+)/);
  const testClassName = classMatch ? classMatch[1] : undefined;

  return {
    status: "ok",
    changedFiles: [
      {
        path: absolutePath,
        changeType: "updated",
        testClassName
      }
    ],
    diffSummary: `Injected new Spock test case into ${testClassName ?? input.targetFilePath}`,
    errors: []
  };
}
