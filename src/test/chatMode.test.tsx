import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { blankGdd } from "@/lib/gddStorage";
import { dicts } from "@/lib/i18n";
import type { GddState } from "@/lib/gddTypes";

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
    <ChatMode docId="d" gdd={blankGdd()} setGdd={setGdd} lang="en" onPolishInWizard={() => {}} onRestart={() => {}} onPreview={() => {}} />,
  );
  const box = screen.getByPlaceholderText(t.chatPlaceholder) as HTMLTextAreaElement;
  const say = (text: string) => {
    fireEvent.change(box, { target: { value: text } });
    fireEvent.keyDown(box, { key: "Enter" });
  };
  return { setGdd, view, box, say };
}

/** ChatMode with a real document state behind it, like on the page. */
function setupLive(start: GddState = blankGdd()) {
  let current = start;
  const Host = () => {
    const [gdd, setGdd] = useState(start);
    current = gdd;
    return <ChatMode docId="d" gdd={gdd} setGdd={setGdd} lang="en" onPolishInWizard={() => {}} onRestart={() => {}} onPreview={() => {}} />;
  };
  const view = render(<Host />);
  const box = () => screen.getByPlaceholderText(t.chatPlaceholder) as HTMLTextAreaElement;
  const say = (text: string) => {
    fireEvent.change(box(), { target: { value: text } });
    fireEvent.keyDown(box(), { key: "Enter" });
  };
  return { view, say, doc: () => current };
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

  it("stopping a quick reply keeps the text the user was typing", async () => {
    send.mockImplementation(() => new Promise(() => {}));
    const { box } = setup();
    fireEvent.change(box, { target: { value: "half a thought" } });
    fireEvent.click(screen.getByText(t.chatSkip));
    fireEvent.click(screen.getByText(t.chatStop));
    expect(box.value).toBe("half a thought");
  });

  it("Try again after a failed quick reply sends the quick reply, not the half-typed text", async () => {
    send.mockRejectedValue(new ChatModeError("exhausted"));
    const { box } = setup();
    fireEvent.change(box, { target: { value: "half a thought" } });
    await act(async () => { fireEvent.click(screen.getByText(t.chatSkip)); });
    await act(async () => { fireEvent.click(screen.getByText("Try again")); });
    expect(send.mock.calls[1][0].messages.at(-1).content).toBe(t.chatSkipMsg);
    expect(box.value).toBe("half a thought");
  });

  it("a message left without an answer goes back into the box", () => {
    window.localStorage.setItem("gddforge:chat:v1", JSON.stringify({
      messages: [{ role: "user", content: "hi" }, { role: "assistant", content: "hello" }, { role: "user", content: "my idea" }], done: false, docId: "d",
    }));
    const { box } = setup();
    expect(box.value).toBe("my idea");
    expect(screen.queryByText("my idea", { selector: "div" })).toBeNull();
  });

  it("follows the chat of another tab while idle, but not in the middle of a turn", async () => {
    const elsewhere = (content: string) => {
      const chat = JSON.stringify({ messages: [{ role: "user", content }, { role: "assistant", content: "ok" }], done: false, docId: "d" });
      window.localStorage.setItem("gddforge:chat:v1", chat);
      act(() => { window.dispatchEvent(new StorageEvent("storage", { key: "gddforge:chat:v1", newValue: chat })); });
    };
    const { say } = setup();
    elsewhere("from the other tab");
    expect(screen.getByText("from the other tab")).toBeTruthy();
    send.mockImplementation(() => new Promise(() => {}));
    say("mine");
    elsewhere("while waiting");
    expect(screen.queryByText("while waiting")).toBeNull();
    expect(screen.getByText("mine")).toBeTruthy();
  });

  it("opening a saved chat doesn't write it again, so another tab keeps its undo steps", () => {
    window.localStorage.setItem("gddforge:chat:v1", JSON.stringify({ messages: [{ role: "user", content: "hi" }], done: false, docId: "d" }));
    const write = vi.spyOn(Storage.prototype, "setItem");
    setup();
    expect(write.mock.calls.filter(([k]) => k === "gddforge:chat:v1")).toHaveLength(0);
    write.mockRestore();
  });

  it("a quick reply keeps the text the user was typing", async () => {
    send.mockResolvedValue({ reply: "ok", updates: {}, done: false });
    const { box } = setup();
    fireEvent.change(box, { target: { value: "half a thought" } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: t.chatSkip })); });
    expect(send).toHaveBeenCalledTimes(1);
    expect(box.value).toBe("half a thought");
  });

  it("an error isn't saved as a chat message and the text goes back into the box", async () => {
    send.mockRejectedValue(new ChatModeError("exhausted"));
    const { box, say } = setup();
    await act(async () => { say("my idea"); });
    expect(screen.getByRole("alert").textContent).toContain(t.aiErrLimit);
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
    const live = setupLive();
    await act(async () => live.say("first"));
    await act(async () => live.say("change the name"));
    expect(live.doc().gameName).toBe("B");
    await act(async () => fireEvent.click(screen.getByText(t.chatUndo)));
    expect(live.doc().gameName).toBe("A");
    await act(async () => fireEvent.click(screen.getByText(t.chatUndo)));
    expect(live.doc().gameName).toBe("");
    expect(screen.queryByText(t.chatUndo)).toBeNull();
  });
});

describe("large AI changes", () => {
  const filled = () => ({ ...blankGdd(), gameName: "Keep", vision: "My own vision", story: "My own story" });

  it("a turn that rewrites many sections says so and can be undone", async () => {
    send.mockResolvedValueOnce({
      reply: "done",
      updates: { gameName: "Pwned", vision: "Rewritten", story: "Rewritten", ui: "Rewritten", goals: "Rewritten" },
      done: false,
    });
    const live = setupLive(filled());
    await act(async () => live.say("what do you think?"));
    const note = screen.getByRole("status");
    expect(note.textContent).toContain("AI changed 5 sections");
    expect(note.textContent).toContain("Vision");
    await act(async () => fireEvent.click(screen.getByText(t.chatUndoShort)));
    expect(live.doc()).toMatchObject({ gameName: "Keep", vision: "My own vision", story: "My own story" });
  });

  it("rewriting a filled section the user didn't name also asks for review", async () => {
    send.mockResolvedValueOnce({ reply: "ok", updates: { story: "Something else" }, done: false });
    const live = setupLive(filled());
    await act(async () => live.say("make the hero braver"));
    expect(screen.getByRole("status").textContent).toContain("Story");
  });

  it("filling empty sections, or one the user asked about, stays quiet", async () => {
    send.mockResolvedValueOnce({ reply: "ok", updates: { mechanics: "Jump", story: "Better story" }, done: false });
    setupLive(filled());
    await act(async () => fireEvent.change(screen.getByPlaceholderText(t.chatPlaceholder), { target: { value: "improve the story please" } }));
    await act(async () => fireEvent.keyDown(screen.getByPlaceholderText(t.chatPlaceholder), { key: "Enter" }));
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByText(t.chatUndo)).toBeTruthy();
  });

  it("the undo survives leaving Chat and a reload", async () => {
    send.mockResolvedValueOnce({ reply: "done", updates: { vision: "Rewritten", story: "Rewritten", ui: "R", goals: "R" }, done: false });
    const first = setupLive(filled());
    await act(async () => first.say("go"));
    const after = first.doc();
    first.view.unmount();
    expect(loadChat()?.undo?.before.vision).toBe("My own vision");

    const again = setupLive(after);
    await act(async () => fireEvent.click(screen.getByText(t.chatUndoShort)));
    expect(again.doc().vision).toBe("My own vision");
  });

  it("is not offered once the document changed elsewhere", async () => {
    send.mockResolvedValueOnce({ reply: "done", updates: { vision: "Rewritten", story: "Rewritten", ui: "R", goals: "R" }, done: false });
    const first = setupLive(filled());
    await act(async () => first.say("go"));
    const edited = { ...first.doc(), vision: "Edited in the wizard" };
    first.view.unmount();
    setupLive(edited);
    expect(screen.queryByText(t.chatUndoShort)).toBeNull();
  });
});
