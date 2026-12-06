import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { dicts } from "@/lib/i18n";
import { blankGdd } from "@/lib/gddStorage";

const toast = vi.fn();
vi.mock("@/hooks/use-toast", () => ({ toast: (...a: unknown[]) => toast(...a) }));
// A tab from before a deploy: the old PDF/DOCX chunk is gone.
vi.mock("@/lib/docGenerators", () => {
  throw new Error("Failed to fetch dynamically imported module");
});

import { exportGdd } from "@/lib/exportActions";

afterEach(cleanup);

describe("resilience", () => {
  it("a render crash shows a reload screen instead of a blank page", () => {
    const Boom = () => {
      throw new Error("boom");
    };
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<ErrorBoundary><Boom /></ErrorBoundary>);
    expect(screen.getByRole("alert").textContent).toMatch(new RegExp(`${dicts.en.crashTitle}|${dicts.tr.crashTitle}`));
  });

  it("a missing export chunk asks for a reload instead of failing", async () => {
    await expect(exportGdd("pdf", blankGdd(), "en")).resolves.toBeUndefined();
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: dicts.en.staleBuildTitle }));
  });
});
