import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SharedOriginNotice } from "@/components/SharedOriginNotice";
import { onSharedOrigin, sharedPagesDomain } from "@/lib/sharedOrigin";

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});
afterEach(cleanup);

describe("shared Pages domain notice", () => {
  it("knows github.io and gitlab.io, and nothing else", () => {
    expect(sharedPagesDomain("someone.github.io")).toBe("github.io");
    expect(sharedPagesDomain("Group.GitLab.io.")).toBe("gitlab.io");
    expect(onSharedOrigin("gddforge.example")).toBe(false);
    expect(onSharedOrigin("localhost")).toBe(false);
    expect(onSharedOrigin("github.io.example.com")).toBe(false);
  });

  it("closes for this visit only and comes back on the next one", () => {
    const { unmount } = render(<SharedOriginNotice lang="en" hostname="someone.gitlab.io" />);
    expect(screen.getByRole("note").textContent).toContain("gitlab.io");
    fireEvent.click(screen.getByText("Got it"));
    expect(screen.queryByRole("note")).toBeNull();
    unmount();
    render(<SharedOriginNotice lang="tr" hostname="someone.github.io" />);
    expect(screen.getByRole("note").textContent).toContain("github.io");
  });

  it("stays in the AI settings, with no way to close it", () => {
    render(<SharedOriginNotice lang="en" hostname="someone.github.io" inline />);
    expect(screen.getByRole("note")).toBeTruthy();
    expect(screen.queryByText("Got it")).toBeNull();
    expect(screen.queryByLabelText("Close")).toBeNull();
  });

  it("is not shown elsewhere", () => {
    render(<SharedOriginNotice lang="en" hostname="localhost" />);
    render(<SharedOriginNotice lang="en" hostname="localhost" inline />);
    expect(screen.queryByRole("note")).toBeNull();
  });
});
