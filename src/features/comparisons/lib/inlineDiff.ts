import type { ComparisonChangeDto, InlineDiffOp } from "../types";

/**
 * A single segment of text rendered inside a diff pane.
 * `context` is only produced by {@link focusSideSegments} to stand in for
 * collapsed unchanged runs.
 */
export type DiffSegmentKind = "equal" | "added" | "removed" | "context";

export type DiffSegment = {
  text: string;
  kind: DiffSegmentKind;
};

const INSERT_OPS = new Set(["insert", "add", "added"]);
const DELETE_OPS = new Set(["delete", "remove", "removed", "del"]);

function normalizeOp(op: string | null | undefined): string {
  return (op ?? "").toLowerCase();
}

export function isInsertOp(op: string | null | undefined): boolean {
  return INSERT_OPS.has(normalizeOp(op));
}

export function isDeleteOp(op: string | null | undefined): boolean {
  return DELETE_OPS.has(normalizeOp(op));
}

function append(out: DiffSegment[], kind: DiffSegmentKind, text: string): void {
  if (!text) return;
  const last = out[out.length - 1];
  if (last && last.kind === kind) {
    last.text += text;
    return;
  }
  out.push({ text, kind });
}

/**
 * Converts backend-provided inline diff operations into segments for one side.
 * Deletions are dropped from the target side, insertions from the source side.
 */
function opsToSegments(ops: InlineDiffOp[], side: "old" | "new"): DiffSegment[] {
  const shouldSkip = side === "old" ? isInsertOp : isDeleteOp;
  const segments: DiffSegment[] = [];
  for (const op of ops) {
    if (shouldSkip(op.op)) continue;
    const kind: DiffSegmentKind = isDeleteOp(op.op)
      ? "removed"
      : isInsertOp(op.op)
        ? "added"
        : "equal";
    append(segments, kind, op.text ?? "");
  }
  return segments;
}

function tokenize(text: string): string[] {
  return text.match(/\s+|[^\s]+/g) ?? [];
}

function normalizeText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function coarseTokenDiff(oldTokens: string[], newTokens: string[]) {
  let start = 0;
  while (
    start < oldTokens.length &&
    start < newTokens.length &&
    oldTokens[start] === newTokens[start]
  ) {
    start += 1;
  }

  let oldEnd = oldTokens.length - 1;
  let newEnd = newTokens.length - 1;
  while (oldEnd >= start && newEnd >= start && oldTokens[oldEnd] === newTokens[newEnd]) {
    oldEnd -= 1;
    newEnd -= 1;
  }

  const oldSegments: DiffSegment[] = [];
  const newSegments: DiffSegment[] = [];
  for (let i = 0; i < start; i += 1) {
    append(oldSegments, "equal", oldTokens[i]);
    append(newSegments, "equal", newTokens[i]);
  }
  for (let i = start; i <= oldEnd; i += 1) append(oldSegments, "removed", oldTokens[i]);
  for (let i = start; i <= newEnd; i += 1) append(newSegments, "added", newTokens[i]);
  const oldSuffixStart = oldEnd + 1;
  const newSuffixStart = newEnd + 1;
  for (let offset = 0; oldSuffixStart + offset < oldTokens.length; offset += 1) {
    append(oldSegments, "equal", oldTokens[oldSuffixStart + offset]);
    append(newSegments, "equal", newTokens[newSuffixStart + offset]);
  }
  return { old: oldSegments, new: newSegments };
}

/**
 * Falls back to a local token-level diff when the backend inline diff is not
 * available (or does not line up with the stored text). The algorithm is a
 * standard LCS over whitespace/word tokens, with a cheap prefix/suffix strategy
 * for very large inputs so the UI never blocks on pathological paragraphs.
 */
export function buildTokenDiff(
  oldText: string,
  newText: string,
): { old: DiffSegment[]; new: DiffSegment[] } {
  const oldTokens = tokenize(oldText);
  const newTokens = tokenize(newText);
  const n = oldTokens.length;
  const m = newTokens.length;

  if (n === 0 && m === 0) return { old: [], new: [] };
  if (n === 0) {
    const segments: DiffSegment[] = [];
    append(segments, "added", newText);
    return { old: [], new: segments };
  }
  if (m === 0) {
    const segments: DiffSegment[] = [];
    append(segments, "removed", oldText);
    return { old: segments, new: [] };
  }
  if (n * m > 1_000_000) return coarseTokenDiff(oldTokens, newTokens);

  const dp: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i -= 1) {
    const row = dp[i];
    const next = dp[i + 1];
    for (let j = m - 1; j >= 0; j -= 1) {
      row[j] =
        oldTokens[i] === newTokens[j]
          ? next[j + 1] + 1
          : Math.max(next[j], row[j + 1]);
    }
  }

  const oldSegments: DiffSegment[] = [];
  const newSegments: DiffSegment[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (oldTokens[i] === newTokens[j]) {
      append(oldSegments, "equal", oldTokens[i]);
      append(newSegments, "equal", newTokens[j]);
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      append(oldSegments, "removed", oldTokens[i]);
      i += 1;
    } else {
      append(newSegments, "added", newTokens[j]);
      j += 1;
    }
  }
  while (i < n) {
    append(oldSegments, "removed", oldTokens[i]);
    i += 1;
  }
  while (j < m) {
    append(newSegments, "added", newTokens[j]);
    j += 1;
  }
  return { old: oldSegments, new: newSegments };
}

/**
 * Builds the highlighted segments for one side of a change. Prefers the
 * backend inline diff when its reconstructed text matches the stored value,
 * otherwise computes a local token diff so highlights stay accurate.
 */
export function buildSideSegments(
  change: Pick<ComparisonChangeDto, "oldText" | "newText" | "metadata" | "category">,
  side: "old" | "new",
): DiffSegment[] {
  const fullText = (side === "old" ? change.oldText : change.newText) ?? "";
  const ops = change.metadata?.inlineDiff;

  if (ops && ops.length > 0) {
    const fromOps = opsToSegments(ops, side);
    const reconstructed = fromOps.map((segment) => segment.text).join("");
    if (normalizeText(reconstructed) === normalizeText(fullText)) {
      return fromOps;
    }
    if (normalizeText(fullText)) {
      const local = buildTokenDiff(change.oldText ?? "", change.newText ?? "");
      return side === "old" ? local.old : local.new;
    }
    return fromOps;
  }

  if (!normalizeText(fullText)) return [];

  const local = buildTokenDiff(change.oldText ?? "", change.newText ?? "");
  const segments = side === "old" ? local.old : local.new;
  if (segments.length > 0) return segments;

  const kind: DiffSegmentKind =
    change.category === "REMOVED" ? "removed" : change.category === "ADDED" ? "added" : "equal";
  return [{ text: fullText, kind }];
}

/**
 * Focus mode keeps only changed segments, collapsing unchanged runs into a
 * single ellipsis so long paragraphs can be scanned without extra scrolling.
 */
export function focusSideSegments(segments: DiffSegment[]): DiffSegment[] {
  const hasChanges = segments.some(
    (segment) => segment.kind === "added" || segment.kind === "removed",
  );
  if (!hasChanges) return segments;

  const focused: DiffSegment[] = [];
  let pendingEllipsis = false;
  for (const segment of segments) {
    if (segment.kind === "equal") {
      if (segment.text.trim() && focused.length > 0) pendingEllipsis = true;
      continue;
    }
    if (pendingEllipsis) {
      append(focused, "context", " … ");
      pendingEllipsis = false;
    }
    append(focused, segment.kind, segment.text);
  }
  return focused;
}
