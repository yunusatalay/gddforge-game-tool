import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { blankGdd } from "@/lib/gddStorage";
import { dicts } from "@/lib/i18n";

const send = vi.fn();
vi.mock("@/lib/chatMode", async (orig) => {
  const real = await orig<typeof import("@/lib/chatMode")>();
  return { ...real, sendChatTurn: (...a: unknown[]) => send(...a) };
});

import { ChatMode } from "@/components/ChatMode";
import { ChatModeError, loadChat } from "@/lib/chatMode";

const t = dicts.en;

function setup() {
  const setGdd = vi.fn();
  const view = render(
    <ChatMode gdd={blankGdd()} setGdd={setGdd} lang="en" onPolishInWizard={() => {}} onRestart={() => {}} onPreview={() => {}} />,
  );
  const box = screen.getByPlaceholderText(t.chatPlaceholder) as HTMLTextAreaElement;
  const say = (text: string) => {
    fireEvent.change(box, { target: { value: text } });
    fireEvent.keyDown(box, { key: "Enter" });
  };
  return { setGdd, view, box, say };
}

beforeEach(() => {
  window.localStorage.clear();
  send.mockReset();
  Element.prototype.scrollTo = () => {}; // jsdom has no scrolling
});
afterEach(cleanup);

describe("chat turns", () => {
  it("leaving mid-turn cancels it and the late reply doesn't touch the document", async () => {
    let resolve!: (v: unknown) => void;
    let signal!: AbortSignal;
    send.mockImplementation((p: { signal: AbortSignal }) => {
      signal = p.signal;
      return new Promise((r) => { resolve = r; });
    });
    const { setGdd, view, say } = setup();
    say("a lighthouse puzzle game");
    view.unmount();
    expect(signal.aborted).toBe(true);
    await act(async () => { resolve({ reply: "nice", updates: { gameName: "X" }, done: false }); });
    expect(setGdd).not.toHaveBeenCalled();
  });

  it("an error isn't saved as a chat message and the text goes back into the box", async () => {
    send.mockRejectedValue(new ChatModeError("exhausted"));
    const { box, say } = setup();
    await act(async () => { say("my idea"); });
    expect(screen.getByRole("alert").textContent).toContain(t.chatErrRate);
    expect(box.value).toBe("my idea");
    expect(loadChat()?.messages ?? []).toEqual([]);
  });

  it("the greeting follows the language and isn't saved", () => {
    setup();
    expect(screen.getByText(t.chatGreeting)).toBeTruthy();
    expect(loadChat()).toBeNull();
  });

  it("a finished chat can be reopened", async () => {
    send.mockResolvedValue({ reply: "All set", updates: {}, done: true });
    const { say } = setup();
    await act(async () => { say("finish"); });
    expect(screen.queryByPlaceholderText(t.chatPlaceholder)).toBeNull();
    fireEvent.click(screen.getByText("Keep chatting"));
    expect(screen.getByPlaceholderText(t.chatPlaceholder)).toBeTruthy();
  });

  it("Stop cancels a slow turn and puts the message back", async () => {
    let signal!: AbortSignal;
    send.mockImplementation((p: { signal: AbortSignal }) => {
      signal = p.signal;
      return new Promise(() => {});
    });
    const { box, say } = setup();
    await act(async () => say("a slow idea"));
    expect(screen.getByText(t.chatThinking)).toBeTruthy();
    await act(async () => fireEvent.click(screen.getByText(t.chatStop)));
    expect(signal.aborted).toBe(true);
    expect(screen.queryByText(t.chatThinking)).toBeNull();
    expect(box.value).toBe("a slow idea");
  });

  it("each AI change can be undone in turn", async () => {
    send.mockResolvedValueOnce({ reply: "one", updates: { gameName: "A" }, done: false });
    send.mockResolvedValueOnce({ reply: "two", updates: { gameName: "B" }, done: false });
    const { setGdd, say } = setup();
    await act(async () => say("first"));
    await act(async () => say("second"));
    setGdd.mockClear();
    await act(async () => fireEvent.click(screen.getByText(t.chatUndo)));
    expect(setGdd).toHaveBeenCalledTimes(1);
    await act(async () => fireEvent.click(screen.getByText(t.chatUndo)));
    expect(setGdd).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(t.chatUndo)).toBeNull();
  });
});
