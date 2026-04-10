"use client";

import { useEffect, useState } from "react";

type ThemeName = "light" | "dark";

export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeName>("light");

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "dark" || current === "light") {
      setTheme(current);
      return;
    }

    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const defaultTheme: ThemeName = prefersDark ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", defaultTheme);
    setTheme(defaultTheme);
  }, []);

  function toggleTheme() {
    const nextTheme: ThemeName = theme === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", nextTheme);
    localStorage.setItem("news-theme", nextTheme);
    setTheme(nextTheme);
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Chuyển giao diện sáng tối"
      style={{
        border: "1px solid var(--border-soft)",
        background: "var(--color-surface)",
        color: "var(--color-text-primary)",
        borderRadius: "999px",
        padding: "0.45rem 0.8rem",
        fontWeight: 600,
        cursor: "pointer",
      }}
    >
      {theme === "light" ? "Giao diện tối" : "Giao diện sáng"}
    </button>
  );
}
