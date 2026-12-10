"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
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
  const date = input.date.trim();
  const endDate = input.endDate?.trim() || null;
  const startTime = input.startTime?.trim() || null;
  const endTime = input.endTime?.trim() || null;
  const color = COLORS.has(input.color ?? "") ? input.color! : "purple";

  if (!title) throw new Error("Vui lòng nhập tên lịch.");
  if (!DATE_RE.test(date)) throw new Error("Ngày không hợp lệ.");
  if (endDate && !DATE_RE.test(endDate)) throw new Error("Ngày kết thúc không hợp lệ.");
  if (endDate && endDate < date) throw new Error("Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.");
  if (startTime && !TIME_RE.test(startTime)) throw new Error("Giờ bắt đầu không hợp lệ.");
  if (endTime && !TIME_RE.test(endTime)) throw new Error("Giờ kết thúc không hợp lệ.");
  if (startTime && endTime && endTime < startTime) {
    throw new Error("Giờ kết thúc phải sau giờ bắt đầu.");
  }

  return { title, note, date, endDate: endDate === date ? null : endDate, startTime, endTime, color };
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
