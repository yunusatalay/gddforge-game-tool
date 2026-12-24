import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { InlineAiDraft, type InlineAiStrings } from "@/components/InlineAiDraft";

const coWriter = vi.fn();
vi.mock("@/lib/aiChat", async (orig) => {
  const real = await orig<typeof import("@/lib/aiChat")>();
  return { ...real, streamCoWriter: (...a: unknown[]) => coWriter(...a) };
});

afterEach(() => {
  cleanup();
  coWriter.mockReset();
});

describe("inline AI draft", () => {
  it("an inline draft that was reset can't refill the card or stop the next one's spinner", async () => {
    const calls: Array<{ onDelta: (s: string) => void; done: () => void; signal: AbortSignal }> = [];
    coWriter.mockImplementation((p: { signal: AbortSignal }, onDelta: (s: string) => void) =>
      new Promise<void>((resolve) => calls.push({ onDelta, done: resolve, signal: p.signal })),
    );
    const strings = Object.fromEntries(
      ["title", "hint", "inputPh", "send", "close", "insert", "replace", "copy", "copied", "thinking", "offline", "rate", "credits", "unknown", "connect"].map((k) => [k, k]),
    ) as unknown as InlineAiStrings;
    render(
      <InlineAiDraft open onClose={() => {}} field="vision" category="" language="en" currentValue="" onApply={() => {}} strings={strings} />,
    );
    const ask = (text: string) => {
      fireEvent.change(screen.getByPlaceholderText("inputPh"), { target: { value: text } });
      fireEvent.click(screen.getByLabelText("send"));
    };
    await act(async () => ask("first"));
    await act(async () => fireEvent.click(screen.getByLabelText("close")));
    expect(calls[0].signal.aborted).toBe(true);
    await act(async () => ask("second"));
    await act(async () => {
      calls[0].onDelta("OLD TEXT");
      calls[0].done();
    });
    expect(screen.queryByText("OLD TEXT")).toBeNull();
    expect(screen.getAllByText("thinking").length > 0).toBeTruthy(); // the second request is still running
    await act(async () => calls[1].onDelta("NEW TEXT"));
    expect(screen.getByText("NEW TEXT")).toBeTruthy();
  });
});
