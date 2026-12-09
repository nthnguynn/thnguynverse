"use client";

import { useEffect } from "react";
import { logout } from "@/app/actions/auth";

// Tự khóa sau 3 phút không thao tác
const IDLE_MS = 3 * 60 * 1000;

// Giữ đồng thời Space + Esc để khóa lại (đăng xuất)
export function LockShortcut() {
  // Tự động khóa khi để yên màn hình quá lâu
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let last = 0;

    const reset = () => {
      const now = Date.now();
      if (now - last < 1000) return; // giảm tần suất đặt lại
      last = now;
      clearTimeout(timer);
      timer = setTimeout(() => logout(), IDLE_MS);
    };

    const events = [
      "mousemove",
      "mousedown",
      "keydown",
      "wheel",
      "scroll",
      "touchstart",
    ] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset(); // bắt đầu đếm

    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, []);

  useEffect(() => {
    const pressed = new Set<string>();
    let fired = false;

    const onDown = (e: KeyboardEvent) => {
      pressed.add(e.key);
      if (!fired && pressed.has("Escape") && pressed.has(" ")) {
        fired = true;
        e.preventDefault();
        logout();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      pressed.delete(e.key);
      if (!pressed.has("Escape") || !pressed.has(" ")) fired = false;
    };
    const clear = () => {
      pressed.clear();
      fired = false;
    };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", clear);
    };
  }, []);

  return null;
}
