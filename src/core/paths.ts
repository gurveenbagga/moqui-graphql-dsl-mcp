import { resolve } from "node:path";

export const DEFAULT_MOQUI_REPO_PATH =
  process.env.MOQUI_REPO_PATH
    ? resolve(process.env.MOQUI_REPO_PATH)
    : "/Users/gurveenkaur/Documents/Work/git/oms/moqui-framework";

export function resolveTargetRepoPath(inputPath?: string): string {
  return resolve((inputPath && inputPath.trim()) || DEFAULT_MOQUI_REPO_PATH);
}

export function isWithinRepo(repoPath: string, absolutePath: string): boolean {
  const normalizedRepo = repoPath.endsWith("/") ? repoPath : `${repoPath}/`;
  return absolutePath === repoPath || absolutePath.startsWith(normalizedRepo);
}

