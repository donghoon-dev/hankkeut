import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { CURRENT_VERSION, RELEASES } from "./changelog";

const SEMVER_RE = /^\d+\.\d+\.\d+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

describe("changelog", () => {
  it("matches package.json version", () => {
    const pkg = JSON.parse(readFileSync(resolve(process.cwd(), "package.json"), "utf8")) as {
      version: string;
    };
    expect(CURRENT_VERSION).toBe(pkg.version);
  });

  it("has valid release entries and stays in sync with CHANGELOG.md", () => {
    const markdown = readFileSync(resolve(process.cwd(), "CHANGELOG.md"), "utf8");
    expect(RELEASES.length).toBeGreaterThan(0);

    const seen = new Set<string>();
    for (const r of RELEASES) {
      expect(r.version).toMatch(SEMVER_RE);
      expect(r.date).toMatch(DATE_RE);
      expect(r.title.trim().length).toBeGreaterThan(0);
      expect(r.items.length).toBeGreaterThan(0);
      expect(seen.has(r.version)).toBe(false);
      seen.add(r.version);
      expect(markdown).toContain(`## v${r.version} (${r.date})`);
    }
  });
});
