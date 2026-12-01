import { act, renderHook } from "@testing-library/react";

import { THEME_KEY, applyTheme, currentTheme, readTheme, saveTheme, useTheme } from "./theme";

const root = document.documentElement;

describe("theme", () => {
  beforeEach(() => {
    localStorage.clear();
    delete root.dataset.theme;
  });
  afterEach(() => vi.restoreAllMocks());

  it("is light when nothing is saved", () => {
    expect(readTheme()).toBe("light");
    expect(currentTheme()).toBe("light");
  });

  it("reads a saved dark or light", () => {
    localStorage.setItem(THEME_KEY, "dark");
    expect(readTheme()).toBe("dark");
    localStorage.setItem(THEME_KEY, "light");
    expect(readTheme()).toBe("light");
  });

  it.each(["blue", "", "DARK"])("reads a bad saved value (%j) as light", (value) => {
    localStorage.setItem(THEME_KEY, value);
    expect(readTheme()).toBe("light");
  });

  it("is light, without crashing, when storage throws on read", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(readTheme()).toBe("light");
  });

  it("still switches, without crashing, when storage throws on save", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    expect(() => saveTheme("dark")).not.toThrow();
    applyTheme("dark");
    expect(root.dataset.theme).toBe("dark");
  });

  it("applies and saves dark, then light", () => {
    applyTheme("dark");
    expect(root.getAttribute("data-theme")).toBe("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
    expect(currentTheme()).toBe("dark");

    applyTheme("light");
    expect(root.hasAttribute("data-theme")).toBe(false);
    expect(localStorage.getItem(THEME_KEY)).toBe("light");
    expect(currentTheme()).toBe("light");
  });

  it("gives React the mode on <html> and updates when it changes", () => {
    root.dataset.theme = "dark";
    const { result, unmount } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("dark");
    act(() => result.current.setTheme("light"));
    expect(result.current.theme).toBe("light");
    unmount();
  });
});
