import { readFileSync } from "fs";
import { z } from "zod";

/**
 * The package version, read from package.json so it can't drift from the
 * published version. package.json sits one level above both `src/` and `dist/`.
 */
export const VERSION = z
  .object({ version: z.string() })
  .parse(JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))).version;

const COMMIT_ID = /^[0-9a-f]{7,64}$/;

/**
 * The commit the Docker build resolved from the build context's `.git` into
 * `dist/commit.txt`, or "unknown" when the file is missing or holds anything
 * else. Never throws: a diagnostic value must not keep the server from starting.
 */
export function readBuildCommit(file: URL = new URL("./commit.txt", import.meta.url)): string {
  try {
    const commit = readFileSync(file, "utf8").trim().toLowerCase();
    return COMMIT_ID.test(commit) ? commit : "unknown";
  } catch {
    return "unknown";
  }
}
