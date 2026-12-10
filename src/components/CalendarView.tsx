"use client";

import { useEffect, useMemo, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createCalendarEntry,
  deleteCalendarEntry,
  updateCalendarEntry,
  type CalendarEntryInput,
} from "@/app/actions/calendar";
import type { CalendarEntryDTO } from "@/lib/calendar";
import { localDateKey } from "@/lib/calendar";
import { getLunarInfo } from "@/lib/lunar";
import { Modal } from "./Modal";
import {
  IconCalendar,
  IconChevron,
  IconClose,
  IconPencil,
  IconPlus,
  IconSearch,
  IconTrash,
} from "./icons";

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

const COLOR_STYLES: Record<string, { dot: string; chip: string; soft: string; fill: string }> = {
  purple: { dot: "bg-violet-500", chip: "border-violet-300/60 bg-violet-500/10", soft: "bg-violet-500", fill: "bg-violet-200/70 dark:bg-violet-500/30" },
  blue: { dot: "bg-blue-500", chip: "border-blue-300/60 bg-blue-500/10", soft: "bg-blue-500", fill: "bg-blue-200/70 dark:bg-blue-500/30" },
  green: { dot: "bg-emerald-500", chip: "border-emerald-300/60 bg-emerald-500/10", soft: "bg-emerald-500", fill: "bg-emerald-200/70 dark:bg-emerald-500/30" },
  amber: { dot: "bg-amber-500", chip: "border-amber-300/60 bg-amber-500/10", soft: "bg-amber-500", fill: "bg-amber-200/70 dark:bg-amber-500/30" },
  pink: { dot: "bg-pink-500", chip: "border-pink-300/60 bg-pink-500/10", soft: "bg-pink-500", fill: "bg-pink-200/70 dark:bg-pink-500/30" },
  red: { dot: "bg-red-500", chip: "border-red-300/60 bg-red-500/10", soft: "bg-red-500", fill: "bg-red-200/70 dark:bg-red-500/30" },
};

const COLOR_OPTIONS = [
  ["purple", "Tím"],
  ["blue", "Xanh dương"],
  ["green", "Xanh lá"],
  ["amber", "Vàng"],
  ["pink", "Hồng"],
  ["red", "Đỏ"],
] as const;

function monthParts(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  return { year, monthNumber };
}

function monthHref(month: string, offset: number) {
  const { year, monthNumber } = monthParts(month);
  const next = new Date(year, monthNumber - 1 + offset, 1);
  return `/calendar?month=${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
}

function monthCells(year: number, monthNumber: number, fixedRows = false) {
  const firstWeekday = (new Date(year, monthNumber - 1, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const cellCount = fixedRows ? 42 : Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const month = `${year}-${String(monthNumber).padStart(2, "0")}`;
  return Array.from({ length: cellCount }, (_, index) => {
    const day = index - firstWeekday + 1;
    if (day < 1 || day > daysInMonth) return null;
    return `${month}-${String(day).padStart(2, "0")}`;
  });
}

function dateFromKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function dateInputValue(key: string) {
  if (!key) return "";
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : key;
}

function formatDateTyping(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function DateTextInput({
  name,
  initialValue,
  required,
  className,
}: {
  name: string;
  initialValue: string;
  required?: boolean;
  className: string;
}) {
  const [value, setValue] = useState(dateInputValue(initialValue));
  return (
    <input
      name={name}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={value}
      onChange={(event) => setValue(formatDateTyping(event.target.value))}
      required={required}
      maxLength={10}
      pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}"
      placeholder="dd/mm/yyyy"
      title="Nhập ngày theo dạng dd/mm/yyyy"
      className={className}
    />
  );
}

function displayDate(key: string, withYear = false) {
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(withYear ? { year: "numeric" } : {}),
  }).format(dateFromKey(key));
}

function timeLabel(entry: CalendarEntryDTO) {
  if (!entry.startTime) return "Cả ngày";
  return entry.endTime ? `${entry.startTime} – ${entry.endTime}` : entry.startTime;
}

function dateRangeLabel(entry: CalendarEntryDTO) {
  if (!entry.endDate || entry.endDate === entry.date) return null;
  const format = (key: string) => new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(dateFromKey(key));
  return `${format(entry.date)} – ${format(entry.endDate)}`;
}

function nextDateKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

function CalendarEntryForm({
  entry,
  initialDate,
  onDone,
  onClose,
}: {
  entry: CalendarEntryDTO | null;
  initialDate: string;
  onDone: () => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [color, setColor] = useState(entry?.color ?? "purple");

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const input: CalendarEntryInput = {
      title: String(form.get("title") ?? ""),
      note: String(form.get("note") ?? ""),
      date: String(form.get("date") ?? ""),
      endDate: String(form.get("endDate") ?? ""),
      startTime: String(form.get("startTime") ?? ""),
      endTime: String(form.get("endTime") ?? ""),
      color,
    };

    startTransition(async () => {
      try {
        if (entry) await updateCalendarEntry(entry.id, input);
        else await createCalendarEntry(input);
        router.refresh();
        onDone();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Không thể lưu lịch. Vui lòng thử lại.");
      }
    });
  }

  function remove() {
    if (!entry || !window.confirm(`Xóa “${entry.title}”?`)) return;
    setError("");
    startTransition(async () => {
      try {
        await deleteCalendarEntry(entry.id);
        router.refresh();
        onDone();
      } catch {
        setError("Không thể xóa lịch. Vui lòng thử lại.");
      }
    });
  }

  const inputClass =
    "w-full rounded-xl border border-edge bg-app/60 px-3.5 py-2.5 text-sm text-fg outline-none transition placeholder:text-fg-faint focus:border-accent focus:ring-2 focus:ring-accent/15";

  return (
    <form onSubmit={save} className="overflow-hidden rounded-2xl border border-edge bg-surface shadow-2xl">
      <div className="flex items-center justify-between border-b border-edge px-5 py-4">
        <div>
          <h2 className="text-lg font-semibold">{entry ? "Sửa lịch" : "Thêm lịch mới"}</h2>
          <p className="mt-0.5 text-xs text-fg-faint">Ghi lại cuộc hẹn, công việc hoặc một điều cần nhớ.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg p-2 text-fg-faint transition hover:bg-surface-2 hover:text-fg">
          <IconClose className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-4 p-5">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Tên lịch</span>
          <input name="title" defaultValue={entry?.title ?? ""} autoFocus required maxLength={160} placeholder="Ví dụ: Hẹn nha sĩ" className={inputClass} />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Từ ngày</span>
            <DateTextInput name="date" required initialValue={entry?.date ?? initialDate} className={inputClass} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Đến ngày <span className="font-normal text-fg-faint">(nếu kéo dài)</span></span>
            <DateTextInput name="endDate" initialValue={entry?.endDate ?? ""} className={inputClass} />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Bắt đầu</span>
            <input name="startTime" type="time" defaultValue={entry?.startTime ?? ""} className={inputClass} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Kết thúc</span>
            <input name="endTime" type="time" defaultValue={entry?.endTime ?? ""} className={inputClass} />
          </label>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Ghi chú</span>
          <textarea name="note" defaultValue={entry?.note ?? ""} rows={4} maxLength={4000} placeholder="Địa điểm, người tham gia, những thứ cần chuẩn bị…" className={`${inputClass} resize-y`} />
        </label>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Màu</legend>
          <div className="flex flex-wrap gap-2">
            {COLOR_OPTIONS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                title={label}
                aria-label={label}
                aria-pressed={color === value}
                onClick={() => setColor(value)}
                className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${
                  color === value ? "scale-110 border-fg" : "border-transparent hover:scale-105"
                }`}
              >
                <span className={`h-5 w-5 rounded-full ${COLOR_STYLES[value].soft}`} />
              </button>
            ))}
          </div>
        </fieldset>

        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
      </div>

      <div className="flex items-center justify-between border-t border-edge bg-surface-2/50 px-5 py-4">
        {entry ? (
          <button type="button" onClick={remove} disabled={pending} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-red-600 transition hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400">
            <IconTrash className="h-4 w-4" /> Xóa
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <button type="button" onClick={onClose} disabled={pending} className="rounded-xl border border-edge px-4 py-2 text-sm text-fg-muted transition hover:border-edge-strong hover:text-fg disabled:opacity-50">Hủy</button>
          <button type="submit" disabled={pending} className="rounded-xl bg-accent px-5 py-2 text-sm font-medium text-white transition hover:bg-accent-soft disabled:cursor-wait disabled:opacity-60">
            {pending ? "Đang lưu…" : entry ? "Lưu thay đổi" : "Thêm vào lịch"}
          </button>
        </div>
      </div>
    </form>
  );
}

function QuickAdd({ date }: { date: string }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    setError("");
    startTransition(async () => {
      try {
        await createCalendarEntry({ title, date, endDate, startTime, color: "purple" });
        setTitle("");
        setStartTime("");
        setEndDate("");
        router.refresh();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Không thể thêm lịch.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="mt-4 rounded-xl border border-accent/25 bg-accent/[0.05] p-3">
      <label htmlFor={`quick-title-${date}`} className="mb-2 block text-xs font-semibold text-accent-soft">
        Nhập nhanh cho ngày này
      </label>
      <div className="flex gap-2">
        <input
          id={`quick-title-${date}`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={160}
          placeholder="Nhập tên lịch rồi Enter…"
          className="min-w-0 flex-1 rounded-lg border border-edge bg-surface px-3 py-2 text-sm outline-none placeholder:text-fg-faint focus:border-accent focus:ring-2 focus:ring-accent/15"
        />
        <input
          value={startTime}
          onChange={(event) => setStartTime(event.target.value)}
          type="time"
          aria-label="Giờ bắt đầu"
          className="w-[104px] rounded-lg border border-edge bg-surface px-2 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
        />
        <button
          type="submit"
          disabled={pending || !title.trim()}
          aria-label="Thêm lịch nhanh"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-white transition hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-40"
        >
          <IconPlus className="h-4 w-4" />
        </button>
      </div>
      <label className="mt-2 flex items-center gap-2 text-xs text-fg-muted">
        <span className="shrink-0">Kéo dài đến</span>
        <input
          value={endDate}
          onChange={(event) => setEndDate(formatDateTyping(event.target.value))}
          type="text"
          inputMode="numeric"
          maxLength={10}
          pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}"
          placeholder="dd/mm/yyyy"
          aria-label="Ngày kết thúc"
          className="min-w-0 flex-1 rounded-lg border border-edge bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
        />
      </label>
      {error && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </form>
  );
}

function YearOverview({
  year,
  today,
  selectedDate,
  entriesByDate,
  onSelect,
  onAdd,
}: {
  year: number;
  today: string;
  selectedDate: string;
  entriesByDate: Record<string, CalendarEntryDTO[]>;
  onSelect: (date: string) => void;
  onAdd: (date: string) => void;
}) {
  return (
    <section className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {Array.from({ length: 12 }, (_, index) => index + 1).map((monthNumber) => {
        const month = `${year}-${String(monthNumber).padStart(2, "0")}`;
        const dates = monthCells(year, monthNumber, true);
        return (
          <div key={month} className="rounded-2xl border border-edge bg-surface p-3 shadow-sm">
            <div className="mb-2 flex items-center justify-between px-1">
              <Link href={`/calendar?month=${month}`} className="font-semibold text-fg transition hover:text-accent-soft">
                Tháng {monthNumber}
              </Link>
              <span className="text-[11px] text-fg-faint">
                {Object.keys(entriesByDate).filter((date) => date.startsWith(month)).length} ngày có lịch
              </span>
            </div>
            <div className="grid grid-cols-7 gap-y-1 text-center">
              {WEEKDAYS.map((day, index) => (
                <span key={day} className={`py-1 text-[10px] font-semibold ${index > 4 ? "text-accent-soft" : "text-fg-faint"}`}>{day}</span>
              ))}
              {dates.map((date, index) => {
                if (!date) return <span key={`empty-${index}`} className="h-9" />;
                const dayEntries = entriesByDate[date] ?? [];
                const paintedEntry = dayEntries[0];
                const colors = paintedEntry ? COLOR_STYLES[paintedEntry.color] ?? COLOR_STYLES.purple : null;
                const previousDate = index % 7 === 0 ? null : dates[index - 1];
                const followingDate = index % 7 === 6 ? null : dates[index + 1];
                const connectsBefore = Boolean(
                  paintedEntry?.endDate && previousDate && entriesByDate[previousDate]?.some((entry) => entry.id === paintedEntry.id),
                );
                const connectsAfter = Boolean(
                  paintedEntry?.endDate && followingDate && entriesByDate[followingDate]?.some((entry) => entry.id === paintedEntry.id),
                );
                const segmentClass = connectsBefore && connectsAfter
                  ? "rounded-none"
                  : connectsBefore
                    ? "rounded-l-none rounded-r-lg"
                    : connectsAfter
                      ? "rounded-l-lg rounded-r-none"
                      : "rounded-lg";
                const lunar = getLunarInfo(date);
                const isToday = date === today;
                const isSelected = date === selectedDate;
                return (
                  <button
                    type="button"
                    key={date}
                    onClick={() => onSelect(date)}
                    onDoubleClick={() => onAdd(date)}
                    title={`${lunar.day}/${lunar.month} âm lịch${lunar.holiday ? ` · ${lunar.holiday}` : ""}${dayEntries.length ? ` · ${dayEntries.length} lịch` : ""} · Bấm đúp để thêm`}
                    className={`relative flex h-9 w-full flex-col items-center justify-center text-xs leading-none transition hover:z-10 hover:brightness-95 ${segmentClass} ${
                      isToday ? "bg-accent font-bold text-white hover:bg-accent-soft" : colors ? colors.fill : "hover:bg-accent/10"
                    } ${isSelected ? "z-10 ring-1 ring-inset ring-accent/70" : ""} ${!isToday && lunar.holiday ? "font-semibold text-red-500" : !isToday ? "text-fg-muted" : ""}`}
                  >
                    <span>{Number(date.slice(8))}</span>
                    <span className={`mt-0.5 text-[7px] ${isToday ? "text-white/80" : lunar.holiday ? "text-red-400" : "text-fg-faint"}`}>
                      {lunar.day === 1 ? `1/${lunar.month}` : lunar.day}
                    </span>
                    {dayEntries.length > 1 && (
                      <span className="absolute right-0.5 top-0.5 flex h-3 min-w-3 items-center justify-center rounded-full bg-fg px-0.5 text-[7px] font-bold text-surface">
                        {dayEntries.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}

function YearsOverview({
  startYear,
  entries,
}: {
  startYear: number;
  entries: CalendarEntryDTO[];
}) {
  const counts = useMemo(() => {
    const byYear: Record<number, { total: number; months: number[] }> = {};
    for (let year = startYear; year < startYear + 12; year++) {
      byYear[year] = { total: 0, months: Array(12).fill(0) };
    }
    for (const entry of entries) {
      const year = Number(entry.date.slice(0, 4));
      const month = Number(entry.date.slice(5, 7)) - 1;
      if (byYear[year] && month >= 0 && month < 12) {
        byYear[year].total += 1;
        byYear[year].months[month] += 1;
      }
    }
    return byYear;
  }, [entries, startYear]);

  return (
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {Array.from({ length: 12 }, (_, index) => startYear + index).map((year) => {
        const data = counts[year];
        const max = Math.max(1, ...data.months);
        return (
          <Link
            key={year}
            href={`/calendar?view=year&year=${year}`}
            className="group rounded-2xl border border-edge bg-surface p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-2xl font-semibold text-fg transition group-hover:text-accent-soft">{year}</p>
                <p className="mt-0.5 text-xs text-fg-faint">{data.total ? `${data.total} lịch` : "Chưa có lịch"}</p>
              </div>
              <IconChevron className="h-5 w-5 text-fg-faint transition group-hover:translate-x-0.5 group-hover:text-accent-soft" />
            </div>
            <div className="mt-5 grid grid-cols-12 items-end gap-1" aria-label={`Phân bố lịch năm ${year}`}>
              {data.months.map((count, monthIndex) => (
                <span key={monthIndex} className="flex flex-col items-center gap-1">
                  <span
                    className={`w-full rounded-sm ${count ? "bg-accent" : "bg-surface-2"}`}
                    style={{ height: `${8 + Math.round((count / max) * 24)}px`, opacity: count ? 0.45 + (count / max) * 0.55 : 1 }}
                    title={`Tháng ${monthIndex + 1}: ${count} lịch`}
                  />
                  <span className="text-[8px] text-fg-faint">{monthIndex + 1}</span>
                </span>
              ))}
            </div>
          </Link>
        );
      })}
    </section>
  );
}

function CalendarListView({
  entries,
  today,
  onEdit,
}: {
  entries: CalendarEntryDTO[];
  today: string;
  onEdit: (entry: CalendarEntryDTO) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"upcoming" | "all" | "past">("upcoming");

  const visibleEntries = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase("vi");
    return entries.filter((entry) => {
      const lastDate = entry.endDate ?? entry.date;
      if (filter === "upcoming" && lastDate < today) return false;
      if (filter === "past" && lastDate >= today) return false;
      if (!keyword) return true;
      return `${entry.title} ${entry.note ?? ""} ${entry.date} ${entry.endDate ?? ""}`
        .toLocaleLowerCase("vi")
        .includes(keyword);
    });
  }, [entries, filter, query, today]);

  const groups = useMemo(() => {
    const result: { month: string; entries: CalendarEntryDTO[] }[] = [];
    for (const entry of visibleEntries) {
      const month = entry.date.slice(0, 7);
      const current = result[result.length - 1];
      if (!current || current.month !== month) result.push({ month, entries: [entry] });
      else current.entries.push(entry);
    }
    return result;
  }, [visibleEntries]);

  const filterOptions = [
    ["upcoming", "Sắp tới"],
    ["all", "Tất cả"],
    ["past", "Đã qua"],
  ] as const;

  return (
    <section className="mx-auto max-w-5xl">
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-edge bg-surface p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative min-w-0 flex-1 sm:max-w-md">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-faint" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm tên lịch hoặc ghi chú…"
            className="w-full rounded-xl border border-edge bg-app/50 py-2.5 pl-9 pr-3 text-sm outline-none placeholder:text-fg-faint focus:border-accent focus:ring-2 focus:ring-accent/15"
          />
        </div>
        <div className="inline-flex w-fit rounded-xl border border-edge bg-surface-2/60 p-1">
          {filterOptions.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${filter === value ? "bg-surface text-accent-soft shadow-sm" : "text-fg-muted hover:text-fg"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-edge bg-surface/50 px-6 py-16 text-center text-sm text-fg-faint">
          {query ? "Không tìm thấy lịch phù hợp." : filter === "upcoming" ? "Không có lịch sắp tới." : "Chưa có lịch nào."}
        </div>
      ) : (
        <div className="space-y-7">
          {groups.map((group) => {
            const [groupYear, groupMonth] = group.month.split("-").map(Number);
            const label = new Intl.DateTimeFormat("vi-VN", { month: "long", year: "numeric" }).format(new Date(groupYear, groupMonth - 1, 1));
            return (
              <div key={group.month}>
                <div className="mb-2 flex items-center gap-3">
                  <h2 className="shrink-0 text-sm font-semibold capitalize text-fg-muted">{label}</h2>
                  <div className="h-px flex-1 bg-edge" />
                  <span className="text-xs text-fg-faint">{group.entries.length} lịch</span>
                </div>
                <div className="overflow-hidden rounded-2xl border border-edge bg-surface shadow-sm">
                  {group.entries.map((entry) => {
                    const colors = COLOR_STYLES[entry.color] ?? COLOR_STYLES.purple;
                    const lunar = getLunarInfo(entry.date);
                    const isPast = (entry.endDate ?? entry.date) < today;
                    const start = dateFromKey(entry.date);
                    const dateText = new Intl.DateTimeFormat("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" }).format(start);
                    return (
                      <button
                        type="button"
                        key={entry.id}
                        onClick={() => onEdit(entry)}
                        className={`group flex w-full gap-3 border-b border-edge px-4 py-3.5 text-left transition last:border-b-0 hover:bg-surface-2/60 sm:gap-4 ${isPast ? "opacity-60 hover:opacity-100" : ""}`}
                      >
                        <span className={`mt-1 h-10 w-1 shrink-0 rounded-full ${colors.dot}`} />
                        <span className="w-28 shrink-0 sm:w-40">
                          <span className="block text-sm font-semibold capitalize text-fg">{dateText}</span>
                          <span className="mt-0.5 block text-[11px] text-fg-faint">Âm lịch {lunar.day}/{lunar.month}</span>
                          {entry.endDate && <span className="mt-1 block text-[11px] font-medium text-accent-soft">đến {new Intl.DateTimeFormat("vi-VN").format(dateFromKey(entry.endDate))}</span>}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-3">
                            <b className="text-sm font-semibold text-fg sm:text-base">{entry.title}</b>
                            <IconPencil className="mt-0.5 h-4 w-4 shrink-0 text-fg-faint opacity-0 transition group-hover:opacity-100" />
                          </span>
                          <span className="mt-1 block text-xs font-medium text-accent-soft">{timeLabel(entry)}</span>
                          {entry.note && <span className="mt-1.5 line-clamp-2 block whitespace-pre-wrap text-sm leading-relaxed text-fg-muted">{entry.note}</span>}
                          {lunar.holiday && <span className="mt-1.5 inline-block rounded-md bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold text-red-500">{lunar.holiday}</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function CalendarView({
  month,
  year,
  startYear,
  view,
  entries,
}: {
  month: string;
  year: number;
  startYear: number;
  view: "month" | "year" | "years" | "list";
  entries: CalendarEntryDTO[];
}) {
  const router = useRouter();
  const today = localDateKey();
  const { year: monthYear, monthNumber } = monthParts(month);
  const todayYear = Number(today.slice(0, 4));
  const initialSelectedDate = view === "years"
    ? todayYear >= startYear && todayYear < startYear + 12 ? today : `${startYear}-01-01`
    : view === "year"
      ? today.startsWith(`${year}-`) ? today : `${year}-01-01`
      : today.startsWith(month) ? today : `${month}-01`;
  const [selectedDate, setSelectedDate] = useState(initialSelectedDate);
  const [editing, setEditing] = useState<CalendarEntryDTO | null | undefined>(undefined);

  useEffect(() => {
    setSelectedDate(initialSelectedDate);
    setEditing(undefined);
  }, [initialSelectedDate]);

  const entriesByDate = useMemo(() => {
    const result: Record<string, CalendarEntryDTO[]> = {};
    for (const entry of entries) {
      const lastDate = entry.endDate ?? entry.date;
      let date = entry.date;
      let safety = 0;
      while (date <= lastDate && safety < 3660) {
        (result[date] ??= []).push(entry);
        date = nextDateKey(date);
        safety += 1;
      }
    }
    return result;
  }, [entries]);

  const cells = useMemo(() => monthCells(monthYear, monthNumber), [monthNumber, monthYear]);

  const selectedEntries = entriesByDate[selectedDate] ?? [];
  const selectedLunar = getLunarInfo(selectedDate);
  const monthTitle = new Intl.DateTimeFormat("vi-VN", { month: "long", year: "numeric" }).format(new Date(monthYear, monthNumber - 1, 1));
  const title = view === "list" ? "Danh sách lịch" : view === "years" ? `${startYear} – ${startYear + 11}` : view === "year" ? `Năm ${year}` : monthTitle;
  const previousHref = view === "years" ? `/calendar?view=years&start=${Math.max(1900, startYear - 12)}` : view === "year" ? `/calendar?view=year&year=${Math.max(1900, year - 1)}` : monthHref(month, -1);
  const nextHref = view === "years" ? `/calendar?view=years&start=${Math.min(2188, startYear + 12)}` : view === "year" ? `/calendar?view=year&year=${Math.min(2199, year + 1)}` : monthHref(month, 1);
  const todayHref = view === "years" ? `/calendar?view=years&start=${todayYear - 5}` : view === "year" ? `/calendar?view=year&year=${todayYear}` : "/calendar";
  const monthViewHref = `/calendar?month=${selectedDate.slice(0, 7)}`;
  const focusedYear = view === "years" ? Number(selectedDate.slice(0, 4)) : view === "year" ? year : monthYear;
  const yearViewHref = `/calendar?view=year&year=${focusedYear}`;
  const yearsViewHref = `/calendar?view=years&start=${Math.max(1900, Math.min(2188, focusedYear - 5))}`;
  const listViewHref = "/calendar?view=list";

  function openNew(date = selectedDate) {
    setSelectedDate(date);
    setEditing(null);
  }

  return (
    <main className="w-full px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-fg-faint">
            <IconCalendar className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-[0.18em]">Lịch của tôi</span>
          </div>
          {view === "year" ? (
            <div className="mt-1 flex items-center gap-1.5">
              <Link
                href={`/calendar?view=year&year=${Math.max(1900, year - 1)}`}
                aria-label="Năm trước"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-fg-faint transition hover:bg-surface hover:text-accent-soft"
              >
                <IconChevron className="h-5 w-5 rotate-180" />
              </Link>
              <label className="relative">
                <span className="sr-only">Chọn năm</span>
                <select
                  value={year}
                  onChange={(event) => router.push(`/calendar?view=year&year=${event.target.value}`)}
                  className="cursor-pointer appearance-none rounded-xl border border-transparent bg-transparent py-1 pl-2 pr-9 text-2xl font-semibold text-fg outline-none transition hover:border-edge hover:bg-surface focus:border-accent focus:ring-2 focus:ring-accent/15 sm:text-3xl"
                >
                  {Array.from({ length: 300 }, (_, index) => 1900 + index).map((optionYear) => (
                    <option key={optionYear} value={optionYear}>Năm {optionYear}</option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-fg-faint">▾</span>
              </label>
              <Link
                href={`/calendar?view=year&year=${Math.min(2199, year + 1)}`}
                aria-label="Năm sau"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-fg-faint transition hover:bg-surface hover:text-accent-soft"
              >
                <IconChevron className="h-5 w-5" />
              </Link>
            </div>
          ) : view === "month" ? (
            <div className="mt-1 flex items-center gap-1.5">
              <Link
                href={monthHref(month, -1)}
                aria-label="Tháng trước"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-fg-faint transition hover:bg-surface hover:text-accent-soft"
              >
                <IconChevron className="h-5 w-5 rotate-180" />
              </Link>
              <h1 className="text-2xl font-semibold capitalize sm:text-3xl">{title}</h1>
              <Link
                href={monthHref(month, 1)}
                aria-label="Tháng sau"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-fg-faint transition hover:bg-surface hover:text-accent-soft"
              >
                <IconChevron className="h-5 w-5" />
              </Link>
            </div>
          ) : (
            <h1 className="mt-1 text-2xl font-semibold capitalize sm:text-3xl">{title}</h1>
          )}
          <div className="mt-3 flex w-fit max-w-full overflow-x-auto rounded-xl border border-edge bg-surface p-1">
            <Link href={monthViewHref} className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${view === "month" ? "bg-accent text-white shadow-sm" : "text-fg-muted hover:text-fg"}`}>Tháng</Link>
            <Link href={yearViewHref} className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${view === "year" ? "bg-accent text-white shadow-sm" : "text-fg-muted hover:text-fg"}`}>Năm</Link>
            <Link href={yearsViewHref} className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${view === "years" ? "bg-accent text-white shadow-sm" : "text-fg-muted hover:text-fg"}`}>Các năm</Link>
            <Link href={listViewHref} className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${view === "list" ? "bg-accent text-white shadow-sm" : "text-fg-muted hover:text-fg"}`}>Danh sách</Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {view === "years" && (
            <Link href={previousHref} aria-label="12 năm trước" className="flex h-10 w-10 items-center justify-center rounded-xl border border-edge bg-surface text-fg-muted transition hover:border-edge-strong hover:text-fg">
              <IconChevron className="h-5 w-5 rotate-180" />
            </Link>
          )}
          {view !== "list" && <Link href={todayHref} className="rounded-xl border border-edge bg-surface px-4 py-2.5 text-sm font-medium text-fg-muted transition hover:border-edge-strong hover:text-fg">Hôm nay</Link>}
          {view === "years" && (
            <Link href={nextHref} aria-label="12 năm sau" className="flex h-10 w-10 items-center justify-center rounded-xl border border-edge bg-surface text-fg-muted transition hover:border-edge-strong hover:text-fg">
              <IconChevron className="h-5 w-5" />
            </Link>
          )}
          {view !== "years" && (
            <button onClick={() => openNew()} className="ml-1 flex h-10 items-center gap-2 rounded-xl bg-accent px-3.5 text-sm font-medium text-white shadow-lg shadow-accent/20 transition hover:bg-accent-soft">
              <IconPlus className="h-4 w-4" /> <span className="hidden sm:inline">Thêm lịch</span>
            </button>
          )}
        </div>
      </div>

      {view === "list" ? (
        <CalendarListView entries={entries} today={today} onEdit={setEditing} />
      ) : view === "years" ? (
        <YearsOverview startYear={startYear} entries={entries} />
      ) : (
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {view === "year" ? (
          <YearOverview
            year={year}
            today={today}
            selectedDate={selectedDate}
            entriesByDate={entriesByDate}
            onSelect={setSelectedDate}
            onAdd={openNew}
          />
        ) : (
        <section className="overflow-hidden rounded-2xl border border-edge bg-surface shadow-sm">
          <div className="overflow-x-auto">
            <div className="min-w-[700px]">
              <div className="grid grid-cols-7 border-b border-edge bg-surface-2/60">
                {WEEKDAYS.map((day, index) => (
                  <div key={day} className={`px-2 py-3 text-center text-xs font-semibold ${index > 4 ? "text-accent-soft" : "text-fg-faint"}`}>{day}</div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {cells.map((date, index) => {
                  if (!date) return <div key={`empty-${index}`} className="min-h-28 border-b border-r border-edge bg-surface-2/20 last:border-r-0" />;
                  const dayEntries = entriesByDate[date] ?? [];
                  const lunar = getLunarInfo(date);
                  const isToday = date === today;
                  const isSelected = date === selectedDate;
                  return (
                    <button
                      type="button"
                      key={date}
                      onClick={() => setSelectedDate(date)}
                      onDoubleClick={() => openNew(date)}
                      className={`relative min-h-28 overflow-visible border-b border-r border-edge p-2 text-left align-top transition hover:bg-accent/5 ${isSelected ? "bg-accent/[0.07] ring-1 ring-inset ring-accent/40" : ""}`}
                    >
                      <span className="mb-1.5 flex items-start justify-between gap-2">
                        <span className={`flex h-7 w-7 items-center justify-center rounded-full text-sm ${isToday ? "bg-accent font-semibold text-white" : lunar.holiday ? "font-semibold text-red-500" : "text-fg-muted"}`}>{Number(date.slice(8))}</span>
                        <span className={`pt-1 text-[10px] ${lunar.holiday ? "font-semibold text-red-500" : "text-fg-faint"}`} title={`${lunar.day}/${lunar.month}/${lunar.year} âm lịch`}>
                          {lunar.label}
                        </span>
                      </span>
                      <span className="block space-y-1">
                        {lunar.holiday && (
                          <span className={`block truncate rounded px-1.5 py-0.5 text-[10px] font-semibold ${lunar.publicHoliday ? "bg-red-500/10 text-red-600 dark:text-red-400" : "bg-amber-500/10 text-amber-700 dark:text-amber-400"}`} title={lunar.holiday}>
                            {lunar.holiday}
                          </span>
                        )}
                        {dayEntries.slice(0, 3).map((entry) => {
                          const colors = COLOR_STYLES[entry.color] ?? COLOR_STYLES.purple;
                          const entryEnd = entry.endDate ?? entry.date;
                          const previousDate = index % 7 === 0 ? null : cells[index - 1];
                          const followingDate = index % 7 === 6 ? null : cells[index + 1];
                          const connectsBefore = Boolean(
                            entry.endDate && previousDate && entry.date <= previousDate && entryEnd >= previousDate,
                          );
                          const connectsAfter = Boolean(
                            entry.endDate && followingDate && entry.date <= followingDate && entryEnd >= followingDate,
                          );
                          const segmentClass = connectsBefore && connectsAfter
                            ? "-mx-[9px] rounded-none border-x-0 px-3"
                            : connectsBefore
                              ? "-ml-[9px] rounded-l-none border-l-0 pl-3"
                              : connectsAfter
                                ? "-mr-[9px] rounded-r-none border-r-0 pr-3"
                                : "";
                          return (
                            <span
                              key={entry.id}
                              role="button"
                              tabIndex={0}
                              onClick={(event) => { event.stopPropagation(); setSelectedDate(date); setEditing(entry); }}
                              onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); setSelectedDate(date); setEditing(entry); } }}
                              className={`relative z-10 block min-h-[23px] truncate rounded-md border px-1.5 py-1 text-[11px] leading-tight text-fg transition hover:z-20 hover:brightness-95 ${colors.chip} ${segmentClass}`}
                              title={`${timeLabel(entry)} · ${entry.title}`}
                            >
                              {!connectsBefore ? (
                                <>
                                  {entry.startTime && entry.date === date && <b className="mr-1 font-semibold">{entry.startTime}</b>}
                                  {entry.title}
                                </>
                              ) : (
                                <span aria-hidden="true">&nbsp;</span>
                              )}
                            </span>
                          );
                        })}
                        {dayEntries.length > 3 && <span className="block pl-1 text-[11px] font-medium text-fg-faint">+{dayEntries.length - 3} lịch khác</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
        )}

        <aside className="h-fit rounded-2xl border border-edge bg-surface p-4 shadow-sm xl:sticky xl:top-7">
          <div className="flex items-start justify-between gap-3 border-b border-edge pb-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-fg-faint">Ngày đã chọn</p>
              <h2 className="mt-1 font-semibold capitalize">{displayDate(selectedDate, true)}</h2>
              <p className="mt-1 text-xs text-fg-faint">
                {selectedLunar.day}/{selectedLunar.month}/{selectedLunar.year} âm lịch{selectedLunar.leap ? " (nhuận)" : ""}
              </p>
              {selectedLunar.holiday && <p className="mt-1 text-xs font-semibold text-red-500">{selectedLunar.holiday}</p>}
            </div>
            <button onClick={() => openNew()} aria-label="Thêm lịch vào ngày này" title="Thêm lịch" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent-soft transition hover:bg-accent/20">
              <IconPlus className="h-5 w-5" />
            </button>
          </div>

          <QuickAdd key={selectedDate} date={selectedDate} />

          {selectedEntries.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-edge px-4 py-5 text-center text-sm text-fg-faint">Chưa có lịch trong ngày này.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {selectedEntries.map((entry) => {
                const colors = COLOR_STYLES[entry.color] ?? COLOR_STYLES.purple;
                return (
                  <button key={entry.id} onClick={() => setEditing(entry)} className="group w-full rounded-xl border border-edge p-3 text-left transition hover:border-edge-strong hover:bg-surface-2/60">
                    <div className="flex items-start gap-2.5">
                      <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${colors.dot}`} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <b className="text-sm font-semibold text-fg">{entry.title}</b>
                          <IconPencil className="h-3.5 w-3.5 shrink-0 text-fg-faint opacity-0 transition group-hover:opacity-100" />
                        </span>
                        {dateRangeLabel(entry) && <span className="mt-1 block text-[11px] font-medium text-fg-faint">{dateRangeLabel(entry)}</span>}
                        <span className="mt-0.5 block text-xs font-medium text-accent-soft">{timeLabel(entry)}</span>
                        {entry.note && <span className="mt-1.5 block whitespace-pre-wrap text-xs leading-relaxed text-fg-muted">{entry.note}</span>}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      </div>
      )}

      {editing !== undefined && (
        <Modal onClose={() => setEditing(undefined)}>
          <CalendarEntryForm entry={editing} initialDate={selectedDate} onDone={() => setEditing(undefined)} onClose={() => setEditing(undefined)} />
        </Modal>
      )}
    </main>
  );
}
