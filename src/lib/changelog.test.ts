import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { compareVersions, parseChangelog, parseVersion, releasesSince } from "./changelog";

const SAMPLE = `# Changelog

Intro text that is not a release.

## [Unreleased]

### Added

- Not released yet.

## [1.10.0] - 2026-12-01

### Added

- A **new** thing that wraps
  onto a second line.
- Another thing.

### Fixed

* A fix.

## [1.9.2] - 2026-11-01

### Changed

- A change.

## [1.2.0] - 2026-01-01

### Added

- Old feature.

[1.10.0]: https://example.com/compare
`;

describe("parseVersion", () => {
  it("reads major, minor and patch", () => {
    expect(parseVersion("1.2.3")).toEqual([1, 2, 3]);
    expect(parseVersion("v10.0.1")).toEqual([10, 0, 1]);
    expect(parseVersion("1.2.3-beta.1")).toEqual([1, 2, 3]);
  });
  it("rejects anything else", () => {
    expect(parseVersion("Unreleased")).toBeNull();
    expect(parseVersion("1.2")).toBeNull();
    expect(parseVersion("")).toBeNull();
  });
});

describe("compareVersions", () => {
  it("compares numerically, not as text", () => {
    expect(compareVersions("1.10.0", "1.9.2")).toBeGreaterThan(0);
    expect(compareVersions("1.2.0", "1.2.0")).toBe(0);
    expect(compareVersions("1.2.0", "2.0.0")).toBeLessThan(0);
  });
});

describe("parseChangelog", () => {
  it("reads releases, sections and items, newest first", () => {
    const releases = parseChangelog(SAMPLE);

    expect(releases.map((r) => r.version)).toEqual(["1.10.0", "1.9.2", "1.2.0"]);
    expect(releases[0]).toEqual({
      version: "1.10.0",
      date: "2026-12-01",
      sections: [
        { title: "Added", items: ["A **new** thing that wraps onto a second line.", "Another thing."] },
        { title: "Fixed", items: ["A fix."] },
      ],
    });
  });

  it("leaves out Unreleased and link definitions", () => {
    const releases = parseChangelog(SAMPLE);
    expect(releases.flatMap((r) => r.sections.flatMap((s) => s.items))).not.toContain("Not released yet.");
  });

  it("copes with missing or malformed content", () => {
    expect(parseChangelog("")).toEqual([]);
    expect(parseChangelog(undefined as unknown as string)).toEqual([]);
    expect(parseChangelog("just some text\n- a stray item")).toEqual([]);
    expect(parseChangelog("## [not-a-version]\n### Added\n- x")).toEqual([]);
    expect(parseChangelog("## [1.0.0]\n### Added\n")).toEqual([]);
    expect(parseChangelog("## [1.0.0]\n- item without a section")).toEqual([]);
  });

  it("accepts versions without brackets or dates", () => {
    expect(parseChangelog("## 2.0.0\n### Added\n- x")).toEqual([
      { version: "2.0.0", date: undefined, sections: [{ title: "Added", items: ["x"] }] },
    ]);
  });

  it("parses the project's own changelog", () => {
    const releases = parseChangelog(readFileSync("CHANGELOG.md", "utf8"));
    const version = JSON.parse(readFileSync("package.json", "utf8")).version;

    expect(releases[0].version).toBe(version);
    expect(releases[0].sections.length).toBeGreaterThan(0);
  });
});

describe("releasesSince", () => {
  const releases = parseChangelog(SAMPLE);

  it("returns the releases after the last seen one, up to the current", () => {
    expect(releasesSince(releases, "1.2.0", "1.10.0").map((r) => r.version)).toEqual(["1.10.0", "1.9.2"]);
    expect(releasesSince(releases, "1.9.2", "1.9.2")).toEqual([]);
  });

  it("returns just the current release when nothing was seen before", () => {
    expect(releasesSince(releases, null, "1.9.2").map((r) => r.version)).toEqual(["1.9.2"]);
    expect(releasesSince(releases, "garbage", "1.9.2").map((r) => r.version)).toEqual(["1.9.2"]);
  });

  it("returns nothing when the current version has no entry", () => {
    expect(releasesSince(releases, null, "3.0.0")).toEqual([]);
  });
});
