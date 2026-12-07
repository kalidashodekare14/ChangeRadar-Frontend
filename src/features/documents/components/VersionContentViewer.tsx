"use client";

import * as React from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { cn } from "@/lib/utils";
import type { VersionContentBlockDto } from "../types";

function BlockContent({ block }: { block: VersionContentBlockDto }) {
  const text = block.text || "";
  switch (block.type) {
    case "heading": {
      const level = block.level ?? 2;
      const className = "font-semibold text-foreground";
      if (level <= 1) return <h1 className={cn("text-2xl", className)}>{text}</h1>;
      if (level === 2) return <h2 className={cn("text-xl", className)}>{text}</h2>;
      if (level === 3) return <h3 className={cn("text-lg", className)}>{text}</h3>;
      return <h4 className={cn("text-base", className)}>{text}</h4>;
    }
    case "list_item":
      return (
        <div className="flex gap-2 text-sm text-foreground">
          <span aria-hidden="true" className="mt-0.5 text-muted-foreground">•</span>
          <p className="whitespace-pre-wrap break-words">{text}</p>
        </div>
      );
    case "table_row":
      return (
        <div className="rounded border border-border bg-muted/30 px-3 py-2 text-sm text-foreground">
          <p className="whitespace-pre-wrap break-words font-mono text-xs">{text}</p>
        </div>
      );
    case "page_marker":
      return (
        <div className="flex items-center gap-3 py-1">
          <div className="h-px flex-1 bg-border" aria-hidden="true" />
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {text || `Page ${block.page ?? ""}`}
          </p>
          <div className="h-px flex-1 bg-border" aria-hidden="true" />
        </div>
      );
    default:
      return <p className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground">{text}</p>;
  }
}

export function VersionContentViewer({
  blocks,
  targetBlockId,
}: {
  blocks: VersionContentBlockDto[];
  targetBlockId?: string | null;
}) {
  const parentRef = React.useRef<HTMLDivElement | null>(null);
  const [highlightedBlockId, setHighlightedBlockId] = React.useState<string | null>(null);

  const rowVirtualizer = useVirtualizer({
    count: blocks.length,
    getScrollElement: () => parentRef.current,
    estimateSize: (index) => {
      const b = blocks[index];
      if (!b) return 56;
      if (b.type === "page_marker") return 40;
      if (b.type === "heading") return 48;
      if (b.type === "table_row") return 56;
      const len = b.text?.length ?? 0;
      return Math.min(240, Math.max(44, Math.ceil(len / 90) * 24 + 20));
    },
    overscan: 8,
  });

  React.useEffect(() => {
    if (!targetBlockId) return;
    const index = blocks.findIndex((b) => b.id === targetBlockId);
    if (index < 0) {
      setHighlightedBlockId(null);
      return;
    }
    setHighlightedBlockId(targetBlockId);
    // Defer to ensure virtualizer has measurements.
    const t = window.setTimeout(() => {
      rowVirtualizer.scrollToIndex(index, { align: "center", behavior: "auto" });
    }, 0);
    return () => window.clearTimeout(t);
  }, [targetBlockId, blocks, rowVirtualizer]);

  if (blocks.length === 0) {
    return <p className="text-sm text-muted-foreground">No extracted content blocks were found for this version.</p>;
  }

  return (
    <div
      ref={parentRef}
      className="h-[70vh] overflow-auto rounded-md border border-border bg-background p-2"
      tabIndex={0}
      aria-label="Version content"
    >
      <div
        style={{
          height: `${rowVirtualizer.getTotalSize()}px`,
          width: "100%",
          position: "relative",
        }}
      >
        {rowVirtualizer.getVirtualItems().map((virtualRow) => {
          const block = blocks[virtualRow.index];
          if (!block) return null;
          const isTarget = highlightedBlockId === block.id;
          return (
            <div
              key={block.id}
              data-index={virtualRow.index}
              ref={rowVirtualizer.measureElement}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                transform: `translateY(${virtualRow.start}px)`,
              }}
              className="px-2 py-1"
            >
              <div
                id={`block-${block.id}`}
                className={cn(
                  "rounded-md px-3 py-2",
                  isTarget && "bg-accent ring-1 ring-ring",
                )}
                data-block-id={block.id}
              >
                {block.sectionPath && block.sectionPath.length > 0 ? (
                  <p className="mb-1 text-xs text-muted-foreground">{block.sectionPath.join(" / ")}</p>
                ) : null}
                <BlockContent block={block} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
