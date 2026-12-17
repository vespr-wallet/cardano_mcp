import { describe, it, expect } from "@jest/globals";
import { mkdtempSync, readFileSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { pathToFileURL } from "url";
import { readBuildCommit, VERSION } from "./version.js";

describe("VERSION", () => {
  it("matches the package.json version", () => {
    const pkg: unknown = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    expect(pkg).toMatchObject({ version: VERSION });
  });
});

describe("readBuildCommit", () => {
  const commitFile = (contents: string): URL => {
    const file = join(mkdtempSync(join(tmpdir(), "build-commit-")), "commit.txt");
    writeFileSync(file, contents);
    return pathToFileURL(file);
  };

  it("reads the commit the image build wrote", () => {
    expect(readBuildCommit(commitFile("81B811F0123456789ABCDEF0123456789ABCDEF0\n"))).toBe(
      "81b811f0123456789abcdef0123456789abcdef0",
    );
  });

  it("reports unknown for a missing, empty or malformed commit file", () => {
    expect(readBuildCommit()).toBe("unknown");
    expect(readBuildCommit(commitFile(""))).toBe("unknown");
    expect(readBuildCommit(commitFile("ref: refs/heads/main"))).toBe("unknown");
  });
});
