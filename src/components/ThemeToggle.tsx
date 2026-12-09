"use client";

import { useEffect, useState } from "react";
import { IconSun, IconMoon } from "./icons";

type Theme = "light" | "dark";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = (localStorage.getItem("theme") as Theme) || "light";
    setTheme(saved);
    setMounted(true);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }

  return (
    <button
      onClick={toggle}
      title={theme === "dark" ? "Chuyển sang sáng" : "Chuyển sang tối"}
      aria-label="Đổi giao diện sáng/tối"
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-edge text-fg-muted transition hover:border-edge-strong hover:text-fg"
    >
      {/* Tránh lệch hydration: chỉ hiện icon sau khi mounted */}
      {mounted &&
        (theme === "dark" ? (
          <IconSun className="h-[18px] w-[18px]" />
        ) : (
          <IconMoon className="h-[18px] w-[18px]" />
        ))}
    </button>
  );
}
