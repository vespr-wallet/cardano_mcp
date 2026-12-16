import { describe, expect, it } from "@jest/globals";
import { applySopsEntries, EnvDupResult, loadEncryptedEnv, parseSopsDotenv } from "./encryptedEnv.js";

describe("encryptedEnv", () => {
  it("decrypts nothing unless DECRYPT_ENV_FILE opts in", () => {
    const env: NodeJS.ProcessEnv = { A: "1" };
    loadEncryptedEnv({ env });
    expect(env).toEqual({ A: "1" });
  });

  it("keeps each value raw after the first '=', including '#', '=' and escaped newlines", () => {
    const text = "# comment\nA=1\n\nB=pa#ss word=x\nPEM=-----BEGIN-----\\nabc\\n-----END-----\n";
    expect(parseSopsDotenv({ text })).toEqual([
      ["A", "1"],
      ["B", "pa#ss word=x"],
      ["PEM", "-----BEGIN-----\\nabc\\n-----END-----"],
    ]);
  });

  it("fills only missing keys and logs one dup-check result per SOPS key, never a value", () => {
    const env: NodeJS.ProcessEnv = { SAME: "fake-same", DIFF: "fake-plain-diff", PLAIN_ONLY: "fake-plain-only" };
    const lines: string[] = [];
    applySopsEntries({
      env,
      entries: [
        ["SAME", "fake-same"],
        ["DIFF", "fake-sops-diff"],
        ["SOPS_ONLY", "fake-sops-only"],
        ["PLAIN_ONLY", ""],
      ],
      log: (line) => lines.push(line),
    });
    expect(env).toEqual({
      SAME: "fake-same",
      DIFF: "fake-plain-diff",
      PLAIN_ONLY: "fake-plain-only",
      SOPS_ONLY: "fake-sops-only",
    });
    expect(lines).toEqual([
      `env-dup-check SAME ${EnvDupResult.match}`,
      `env-dup-check DIFF ${EnvDupResult.differs}`,
      `env-dup-check SOPS_ONLY ${EnvDupResult.onlyInSops}`,
      `env-dup-check PLAIN_ONLY ${EnvDupResult.onlyInPlain}`,
    ]);
    expect(lines.some((line) => line.includes("fake-"))).toBe(false);
  });

  it("logs a set-but-empty plain var as differs and keeps it winning over sops", () => {
    const env: NodeJS.ProcessEnv = { EMPTY: "" };
    const lines: string[] = [];
    applySopsEntries({ env, entries: [["EMPTY", "fake-sops"]], log: (line) => lines.push(line) });
    expect(env).toEqual({ EMPTY: "" });
    expect(lines).toEqual([`env-dup-check EMPTY ${EnvDupResult.differs}`]);
  });
});
