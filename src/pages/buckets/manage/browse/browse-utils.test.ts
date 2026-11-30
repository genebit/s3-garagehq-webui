import { describe, expect, it } from "vitest";
import {
  canMoveInto,
  describeCount,
  describeFailures,
  parentPrefix,
  describeKeys,
  keyName,
  objectPath,
  previewKind,
  selectRange,
  splitExtension,
} from "./browse-utils";

describe("splitExtension", () => {
  it("splits on the last dot", () => {
    expect(splitExtension("photo.final.jpg")).toEqual(["photo.final", ".jpg"]);
  });
  it("treats dotfiles and dotless names as having no extension", () => {
    expect(splitExtension(".env")).toEqual([".env", ""]);
    expect(splitExtension("README")).toEqual(["README", ""]);
  });
});

describe("keyName", () => {
  it("returns the last segment of files and folders", () => {
    expect(keyName("a/b/c.txt")).toBe("c.txt");
    expect(keyName("a/b/")).toBe("b");
    expect(keyName("top.txt")).toBe("top.txt");
  });
});

describe("objectPath", () => {
  it("percent-encodes each key segment but keeps the slashes", () => {
    expect(objectPath("my bucket", "docs/report #1 (final)?.txt")).toBe(
      "/browse/my%20bucket/docs/report%20%231%20(final)%3F.txt"
    );
    expect(objectPath("b", "ünï/%.txt")).toBe("/browse/b/%C3%BCn%C3%AF/%25.txt");
    expect(objectPath("b", "folder/")).toBe("/browse/b/folder/");
  });
});

describe("previewKind", () => {
  it("detects images, media, pdf and text", () => {
    expect(previewKind("a.PNG")).toBe("image");
    expect(previewKind("clip", "video/mp4")).toBe("video");
    expect(previewKind("song.mp3")).toBe("audio");
    expect(previewKind("doc.pdf")).toBe("pdf");
    expect(previewKind("data.json", null, 100)).toBe("text");
  });
  it("skips text previews for files of 1 MB or more", () => {
    expect(previewKind("big.log", "text/plain", 1024 * 1024)).toBe("none");
    expect(previewKind("small.log", "text/plain", 1024 * 1024 - 1)).toBe("text");
  });
  it("falls back to none for unknown types", () => {
    expect(previewKind("archive.zip", "application/zip")).toBe("none");
  });
});

describe("selectRange", () => {
  const rows = ["a", "b", "c", "d", "e"];

  it("selects every row between the anchor and the target", () => {
    const res = selectRange(rows, ["a"], "a", "d", true);
    expect([...res.selected].sort()).toEqual(["a", "b", "c", "d"]);
    expect(res.changed).toEqual(["b", "c", "d"]);
  });
  it("works upwards and orders changes from the anchor outward", () => {
    expect(selectRange(rows, ["e"], "e", "b", true).changed).toEqual(["d", "c", "b"]);
  });
  it("clears the range when the target is being unchecked", () => {
    const res = selectRange(rows, ["a", "b", "c", "d"], "a", "c", false);
    expect(res.selected).toEqual(["d"]);
  });
  it("toggles only the target when the anchor is not on the page", () => {
    const res = selectRange(rows, ["x"], "gone", "c", true);
    expect([...res.selected].sort()).toEqual(["c", "x"]);
    expect(res.changed).toEqual(["c"]);
  });
});

describe("describeKeys", () => {
  it("names a single file or folder", () => {
    expect(describeKeys(["a/b.txt"])).toBe('"b.txt"');
    expect(describeKeys(["a/pics/"])).toBe('the folder "pics" and everything in it');
  });
  it("counts mixed selections", () => {
    expect(describeKeys(["a.txt", "b.txt", "c/"])).toBe(
      "2 files and 1 folder and everything in it"
    );
  });
});

describe("parentPrefix", () => {
  it("returns the folder a file or folder is in", () => {
    expect(parentPrefix("a/b/c.txt")).toBe("a/b/");
    expect(parentPrefix("a/b/")).toBe("a/");
    expect(parentPrefix("top.txt")).toBe("");
    expect(parentPrefix("top/")).toBe("");
  });
});

describe("canMoveInto", () => {
  it("allows moving files into another folder", () => {
    expect(canMoveInto("photos/", ["a.txt", "b.txt"])).toBe(true);
    expect(canMoveInto("", ["docs/a.txt"])).toBe(true);
  });
  it("refuses a folder into itself or its subtree", () => {
    expect(canMoveInto("docs/", ["docs/"])).toBe(false);
    expect(canMoveInto("docs/inner/", ["a.txt", "docs/"])).toBe(false);
  });
  it("allows a folder into a sibling that shares its name prefix", () => {
    expect(canMoveInto("docs-old/", ["docs/"])).toBe(true);
  });
  it("refuses when everything is already there", () => {
    expect(canMoveInto("photos/", ["photos/a.txt"])).toBe(false);
    expect(canMoveInto("photos/", ["photos/a.txt", "b.txt"])).toBe(true);
  });
  it("refuses nothing to move", () => {
    expect(canMoveInto("photos/", [])).toBe(false);
  });
});

describe("describeFailures", () => {
  it("names up to two items and counts the rest", () => {
    expect(describeFailures(["a/x.txt"])).toBe('"x.txt"');
    expect(describeFailures(["x.txt", "y/"])).toBe('"x.txt" and "y"');
    expect(describeFailures(["x", "y", "z", "w"])).toBe('"x", "y" and 2 more');
  });
});

describe("describeCount", () => {
  it("names a single item and counts several", () => {
    expect(describeCount(["docs/a.txt"])).toBe('"a.txt"');
    expect(describeCount(["a", "b", "c"])).toBe("3 items");
  });
});
