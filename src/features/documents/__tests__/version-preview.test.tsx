// @vitest-environment jsdom
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { VersionContentViewer } from "../components/VersionContentViewer";
import type { VersionContentBlockDto } from "../types";

const scrollToIndexMock = vi.fn();

vi.mock("@tanstack/react-virtual", () => ({
  useVirtualizer: (opts: { count: number }) => ({
    getTotalSize: () => opts.count * 60,
    getVirtualItems: () =>
      Array.from({ length: opts.count }).map((_, index) => ({
        index,
        start: index * 60,
        key: index,
      })),
    scrollToIndex: scrollToIndexMock,
    measureElement: () => undefined,
  }),
}));

afterEach(() => {
  cleanup();
  scrollToIndexMock.mockReset();
});

const blocks: VersionContentBlockDto[] = [
  { id: "b1", type: "heading", level: 1, text: "Agreement", sectionPath: ["Agreement"], page: 1 },
  { id: "b2", type: "paragraph", level: null, text: "First paragraph", sectionPath: ["Agreement"], page: 1 },
  { id: "b3", type: "paragraph", level: null, text: "Target paragraph", sectionPath: ["Agreement"], page: 2 },
];

describe("VersionContentViewer", () => {
  it("renders extracted blocks as text", () => {
    render(<VersionContentViewer blocks={blocks} />);
    expect(screen.getByRole("heading", { name: "Agreement" })).toBeInTheDocument();
    expect(screen.getByText("First paragraph")).toBeInTheDocument();
    expect(screen.getByText("Target paragraph")).toBeInTheDocument();
  });

  it("scrolls to and highlights the requested block", async () => {
    render(<VersionContentViewer blocks={blocks} targetBlockId="b3" />);

    await waitFor(() => {
      expect(scrollToIndexMock).toHaveBeenCalled();
    });
    const call = scrollToIndexMock.mock.calls[0];
    expect(call[0]).toBe(2); // index of b3

    const target = document.getElementById("block-b3");
    expect(target).not.toBeNull();
    expect(target?.className).toContain("ring-ring");
  });

  it("shows a safe fallback when there are no blocks", () => {
    render(<VersionContentViewer blocks={[]} />);
    expect(screen.getByText(/no extracted content blocks/i)).toBeInTheDocument();
  });
});
