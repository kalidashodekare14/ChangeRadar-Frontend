import { describe, expect, it } from "vitest";
import { buildSideSegments, buildTokenDiff, focusSideSegments } from "../lib/inlineDiff";

function text(segments: Array<{ text: string }>): string {
  return segments.map((segment) => segment.text).join("");
}

function kinds(segments: Array<{ text: string; kind: string }>): string[] {
  return segments.map((segment) => `${segment.kind}:${segment.text}`);
}

describe("inlineDiff", () => {
  it("highlights changed words with a local token diff", () => {
    const diff = buildTokenDiff("The quick brown fox", "The quick red fox");
    expect(text(diff.old)).toBe("The quick brown fox");
    expect(text(diff.new)).toBe("The quick red fox");
    expect(diff.old.some((segment) => segment.kind === "removed" && segment.text.trim() === "brown")).toBe(true);
    expect(diff.new.some((segment) => segment.kind === "added" && segment.text.trim() === "red")).toBe(true);
    // Unchanged words stay unhighlighted.
    expect(diff.old.some((segment) => segment.kind === "equal" && segment.text.includes("quick"))).toBe(true);
  });

  it("prefers backend inline ops when they line up with the stored text", () => {
    const change = {
      oldText: "Hello world",
      newText: "Hello brave world",
      category: "MODIFIED",
      metadata: {
        inlineDiff: [
          { op: "equal", text: "Hello " },
          { op: "insert", text: "brave " },
          { op: "equal", text: "world" },
        ],
      },
    };

    const oldSide = buildSideSegments(change, "old");
    const newSide = buildSideSegments(change, "new");

    expect(text(oldSide)).toBe("Hello world");
    expect(oldSide.every((segment) => segment.kind === "equal")).toBe(true);
    expect(text(newSide)).toBe("Hello brave world");
    expect(newSide.some((segment) => segment.kind === "added" && segment.text === "brave ")).toBe(true);
  });

  it("falls back to the stored text when inline ops do not match", () => {
    const change = {
      oldText: "Old text 1",
      newText: "New text 1",
      category: "MODIFIED",
      metadata: {
        inlineDiff: [
          { op: "equal", text: "Prefix " },
          { op: "insert", text: "change 1" },
        ],
      },
    };

    const oldSide = buildSideSegments(change, "old");
    const newSide = buildSideSegments(change, "new");

    expect(text(oldSide)).toBe("Old text 1");
    expect(text(newSide)).toBe("New text 1");
    expect(oldSide).toEqual(
      expect.arrayContaining([{ text: "Old", kind: "removed" }]),
    );
    expect(newSide).toEqual(
      expect.arrayContaining([{ text: "New", kind: "added" }]),
    );
  });

  it("focus mode keeps changed segments and collapses unchanged runs", () => {
    const focused = focusSideSegments([
      { text: "A long intro ", kind: "equal" },
      { text: "bad", kind: "removed" },
      { text: " and more text ", kind: "equal" },
      { text: "worse", kind: "removed" },
      { text: " tail", kind: "equal" },
    ]);

    expect(kinds(focused)).toEqual([
      "removed:bad",
      "context: … ",
      "removed:worse",
    ]);
  });

  it("focus mode leaves unchanged text alone when there is nothing to focus", () => {
    const segments = [
      { text: "Same ", kind: "equal" as const },
      { text: "text", kind: "equal" as const },
    ];
    expect(focusSideSegments(segments)).toEqual(segments);
  });
});
