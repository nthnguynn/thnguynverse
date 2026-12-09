"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { login, type LoginState } from "@/app/actions/auth";

const LEN = 6;

function Hint() {
  const { pending } = useFormStatus();
  if (!pending) return null;
  return <p className="mt-4 text-center text-base text-white/60">Đang mở khóa…</p>;
}

export function PinForm() {
  const [state, formAction] = useActionState<LoginState, FormData>(login, {});
  const [digits, setDigits] = useState<string[]>(Array(LEN).fill(""));
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const pin = digits.join("");

  // Nhập đủ 6 số -> tự mở khóa
  useEffect(() => {
    if (pin.length === LEN) formRef.current?.requestSubmit();
  }, [pin]);

  // Sai PIN -> xóa trắng, focus ô đầu
  useEffect(() => {
    if (state?.error) {
      setDigits(Array(LEN).fill(""));
      refs.current[0]?.focus();
    }
  }, [state]);

  function handleChange(i: number, e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value.replace(/\D/g, "");
    setDigits((prev) => {
      const next = [...prev];
      if (v.length <= 1) {
        next[i] = v;
        if (v && i < LEN - 1) refs.current[i + 1]?.focus();
      } else {
        const chars = v.slice(0, LEN - i).split("");
        chars.forEach((c, k) => (next[i + k] = c));
        refs.current[Math.min(i + chars.length, LEN - 1)]?.focus();
      }
      return next;
    });
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      e.preventDefault();
      setDigits((prev) => {
        const next = [...prev];
        if (next[i]) next[i] = "";
        else if (i > 0) {
          next[i - 1] = "";
          refs.current[i - 1]?.focus();
        }
        return next;
      });
    } else if (e.key === "ArrowLeft" && i > 0) {
      refs.current[i - 1]?.focus();
    } else if (e.key === "ArrowRight" && i < LEN - 1) {
      refs.current[i + 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LEN);
    if (!text) return;
    e.preventDefault();
    const next = Array(LEN).fill("");
    text.split("").forEach((c, k) => (next[k] = c));
    setDigits(next);
    refs.current[Math.min(text.length, LEN - 1)]?.focus();
  }

  return (
    <form ref={formRef} action={formAction}>
      <input type="hidden" name="pin" value={pin} />
      <div className="flex justify-center gap-2.5 sm:gap-3">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="password"
            inputMode="numeric"
            autoComplete="off"
            autoFocus={i === 0}
            maxLength={1}
            value={d}
            onChange={(e) => handleChange(i, e)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.target.select()}
            className={`h-14 w-12 rounded-2xl border border-black bg-white/5 text-center text-2xl text-white caret-transparent outline-none transition sm:h-16 sm:w-14 ${
              d ? "bg-white/10" : ""
            } focus:ring-2 focus:ring-white/15`}
          />
        ))}
      </div>
      {state?.error && (
        <p className="mt-4 text-center text-base text-red-400">{state.error}</p>
      )}
      <Hint />
    </form>
  );
}
