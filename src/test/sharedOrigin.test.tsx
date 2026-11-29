import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SharedOriginNotice } from "@/components/SharedOriginNotice";
import { onSharedGithubOrigin } from "@/lib/sharedOrigin";

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});
afterEach(cleanup);

describe("github.io notice", () => {
  it("only on github.io, and only until dismissed", () => {
    expect(onSharedGithubOrigin("someone.github.io")).toBe(true);
    expect(onSharedGithubOrigin("gddforge.example")).toBe(false);
    expect(onSharedGithubOrigin("localhost")).toBe(false);

    const { unmount } = render(<SharedOriginNotice lang="en" hostname="someone.github.io" />);
    fireEvent.click(screen.getByText("Got it"));
    expect(screen.queryByRole("note")).toBeNull();
    unmount();
    render(<SharedOriginNotice lang="tr" hostname="someone.github.io" />);
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("is not shown elsewhere", () => {
    render(<SharedOriginNotice lang="en" hostname="localhost" />);
    expect(screen.queryByRole("note")).toBeNull();
  });
});
