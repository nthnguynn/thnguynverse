"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const COLORS = new Set(["purple", "blue", "green", "amber", "pink", "red"]);

export type CalendarEntryInput = {
  title: string;
  note?: string | null;
  date: string;
  endDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  color?: string | null;
};

function cleanInput(input: CalendarEntryInput) {
  const title = input.title.trim();
  const note = input.note?.trim() || null;
  const date = normalizeDate(input.date, "Ngày bắt đầu");
  const endDate = input.endDate?.trim() ? normalizeDate(input.endDate, "Ngày kết thúc") : null;
  const startTime = input.startTime?.trim() || null;
  const endTime = input.endTime?.trim() || null;
  const color = COLORS.has(input.color ?? "") ? input.color! : "purple";

  if (!title) throw new Error("Vui lòng nhập tên lịch.");
  if (endDate && endDate < date) throw new Error("Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.");
  if (startTime && !TIME_RE.test(startTime)) throw new Error("Giờ bắt đầu không hợp lệ.");
  if (endTime && !TIME_RE.test(endTime)) throw new Error("Giờ kết thúc không hợp lệ.");
  if (startTime && endTime && endTime < startTime) {
    throw new Error("Giờ kết thúc phải sau giờ bắt đầu.");
  }

  return { title, note, date, endDate: endDate === date ? null : endDate, startTime, endTime, color };
}

function normalizeDate(raw: string, label: string) {
  const value = raw.trim();
  let year: number;
  let month: number;
  let day: number;

  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else if (dmy) {
    day = Number(dmy[1]);
    month = Number(dmy[2]);
    year = Number(dmy[3]);
  } else {
    throw new Error(`${label} phải có dạng dd/mm/yyyy.`);
  }

  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new Error(`${label} không hợp lệ.`);
  }

  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export async function createCalendarEntry(input: CalendarEntryInput) {
  const created = await prisma.calendarEntry.create({ data: cleanInput(input) });
  revalidatePath("/calendar");
  return created.id;
}

export async function updateCalendarEntry(id: string, input: CalendarEntryInput) {
  await prisma.calendarEntry.update({
    where: { id },
    data: cleanInput(input),
  });
  revalidatePath("/calendar");
}

export async function deleteCalendarEntry(id: string) {
  await prisma.calendarEntry.delete({ where: { id } });
  revalidatePath("/calendar");
}
