import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { THEME_KEY } from "../lib/theme";
import { renderApp } from "../../test/render";
import { ThemeToggle } from "./ThemeToggle";

const root = document.documentElement;
const icon = () => screen.getByRole("button").querySelector("svg")?.getAttribute("data-icon");

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    delete root.dataset.theme;
  });
  afterEach(() => vi.unstubAllGlobals());

  it("offers dark mode with a moon while light", () => {
    render(<ThemeToggle />);
    const button = screen.getByRole("button", { name: "Switch to dark mode" });
    expect(button).toHaveAttribute("title", "Switch to dark mode");
    expect(icon()).toBe("moon");
  });

  it("switches to dark and back on click", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);

    await user.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(screen.getByRole("button")).toHaveAccessibleName("Switch to light mode");
    expect(screen.getByRole("button")).toHaveAttribute("title", "Switch to light mode");
    expect(icon()).toBe("sun");
    expect(root.dataset.theme).toBe("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");

    await user.click(screen.getByRole("button", { name: "Switch to light mode" }));
    expect(screen.getByRole("button")).toHaveAccessibleName("Switch to dark mode");
    expect(icon()).toBe("moon");
    expect(root.hasAttribute("data-theme")).toBe(false);
    expect(localStorage.getItem(THEME_KEY)).toBe("light");
  });

  it("works from the keyboard with Enter and Space", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    await user.tab();
    expect(screen.getByRole("button")).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(root.dataset.theme).toBe("dark");
    await user.keyboard(" ");
    expect(root.hasAttribute("data-theme")).toBe(false);
  });

  it("sits in the top bar after the saved note", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("[]", { headers: { "Content-Type": "application/json" } })),
    );
    renderApp("/organizations");
    const note = screen.getByText("All changes saved");
    const toggle = screen.getByRole("button", { name: "Switch to dark mode" });
    expect(toggle.closest(".topbar")).not.toBeNull();
    expect(note.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
