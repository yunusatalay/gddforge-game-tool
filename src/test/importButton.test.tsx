import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";

const toast = vi.fn();
vi.mock("@/hooks/use-toast", () => ({ toast: (...a: unknown[]) => toast(...a) }));

import { ImportJsonButton } from "@/components/wizard/ImportJsonButton";
import { dicts } from "@/lib/i18n";

afterEach(() => {
  cleanup();
  toast.mockReset();
});

async function pick(lang: "tr" | "en", content: unknown) {
  const onImport = vi.fn();
  const { container } = render(<ImportJsonButton lang={lang} onImport={onImport}>Load</ImportJsonButton>);
  const input = container.querySelector("input[type=file]") as HTMLInputElement;
  const file = new File([JSON.stringify(content)], "doc.gddforge.json", { type: "application/json" });
  await act(async () => {
    fireEvent.change(input, { target: { files: [file] } });
    await new Promise((r) => setTimeout(r, 0));
  });
  return onImport;
}

describe("importing a file from a newer version", () => {
  it("is refused with its own message, in either language", async () => {
    for (const lang of ["en", "tr"] as const) {
      const onImport = await pick(lang, { app: "gddforge", version: 2, gdd: { gameName: "Future" } });
      expect(onImport).not.toHaveBeenCalled();
      expect(toast).toHaveBeenLastCalledWith(expect.objectContaining({ title: dicts[lang].importNewerTitle, variant: "destructive" }));
    }
  });

  it("a current file still imports", async () => {
    const onImport = await pick("en", { app: "gddforge", version: 1, gdd: { gameName: "Now" } });
    expect(onImport).toHaveBeenCalledWith(expect.objectContaining({ gameName: "Now" }));
  });
});
