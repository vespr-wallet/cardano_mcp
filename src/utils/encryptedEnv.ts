import { execFileSync } from "node:child_process";
import { createHash, timingSafeEqual } from "node:crypto";

/**
 * The hosted prod env lives encrypted in git. Only the hosted deploy opts in, by setting DECRYPT_ENV_FILE (a
 * DigitalOcean app var), so npx/stdio users, local runs and the tests never run sops. When set, sops decrypts that file
 * with SOPS_AGE_KEY and startup fails without it. Variables already set (platform, shell) still win. Logs go to stderr
 * because stdout carries the MCP stdio protocol.
 */
export function loadEncryptedEnv(args: { env: NodeJS.ProcessEnv }): void {
  const path = args.env.DECRYPT_ENV_FILE;
  if (!path) {
    return;
  }
  const decrypted = execFileSync("sops", ["decrypt", path], { stdio: ["ignore", "pipe", "inherit"] });
  applySopsEntries({
    env: args.env,
    entries: parseSopsDotenv({ text: decrypted.toString("utf8") }),
    log: console.error,
  });
}

/** Applies the decrypted entries without overriding variables that are already set. */
export function applySopsEntries(args: {
  env: NodeJS.ProcessEnv;
  entries: Array<[string, string]>;
  log: (line: string) => void;
}): void {
  // ponytail: temporary env-dup-check; remove once the duplicate DigitalOcean plain env vars are deleted.
  logEnvDupCheck({ plain: args.env, sops: args.entries, log: args.log });
  for (const [key, value] of args.entries) {
    args.env[key] ??= value;
  }
}

export enum EnvDupResult {
  match = "match",
  differs = "differs",
  onlyInSops = "only-in-sops",
  onlyInPlain = "only-in-plain",
}

/**
 * Temporary: compares each SOPS key with the plain env value set before SOPS is applied, so the duplicate plain vars
 * can be deleted safely. Logs key names and results only, never values, and never fails startup.
 */
export function logEnvDupCheck(args: {
  plain: NodeJS.ProcessEnv;
  sops: Array<[string, string]>;
  log: (line: string) => void;
}): void {
  try {
    for (const [key, sopsValue] of args.sops) {
      args.log(`env-dup-check ${key} ${compareEnvValue({ plain: args.plain[key], sops: sopsValue })}`);
    }
  } catch {
    // The error could quote a value, so only the fact is logged.
    try {
      args.log("env-dup-check error");
    } catch {
      // ponytail: logging itself failed; the temporary check must never interrupt startup.
    }
  }
}

function compareEnvValue(args: { plain: string | undefined; sops: string }): EnvDupResult {
  // A plain var that is set but empty still wins over sops, so it must read as differs, not as safe to delete.
  if (args.plain === undefined && args.sops !== "") {
    return EnvDupResult.onlyInSops;
  }
  const plain = args.plain ?? "";
  if (args.sops === "" && plain !== "") {
    return EnvDupResult.onlyInPlain;
  }
  const digest = (value: string): Buffer => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(plain), digest(args.sops)) ? EnvDupResult.match : EnvDupResult.differs;
}

/**
 * Reads sops's dotenv output: one raw `KEY=value` per line, no quoting or inline comments, exactly what
 * `sops exec-env` hands a process. A general dotenv parser would cut a value at ` #`.
 */
export function parseSopsDotenv(args: { text: string }): Array<[string, string]> {
  return args.text
    .split("\n")
    .filter((line) => line !== "" && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const at = line.indexOf("=");
      return [line.slice(0, at), line.slice(at + 1)];
    });
}
