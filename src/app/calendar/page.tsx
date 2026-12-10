import { prisma } from "@/lib/prisma";
import { Nav, type Counts } from "@/components/Nav";
import { CalendarView } from "@/components/CalendarView";
import { localDateKey, validMonth, validYear } from "@/lib/calendar";

export const dynamic = "force-dynamic";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; view?: string; year?: string; start?: string }>;
}) {
  const params = await searchParams;
  const today = localDateKey();
  const currentYear = Number(today.slice(0, 4));
  const view = params.view === "year" || params.view === "years" || params.view === "list" ? params.view : "month";
  const year = validYear(params.year) ?? currentYear;
  const startYear = Math.min(2188, validYear(params.start) ?? currentYear - 5);
  const month = validMonth(params.month) ?? today.slice(0, 7);
  const [yearNumber, monthNumber] = month.split("-").map(Number);
  const nextMonth = new Date(yearNumber, monthNumber, 1);
  const nextMonthKey = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, "0")}`;
  const rangeStart = view === "years" ? `${startYear}-01-01` : view === "year" ? `${year}-01-01` : `${month}-01`;
  const rangeEnd = view === "years" ? `${startYear + 12}-01-01` : view === "year" ? `${year + 1}-01-01` : `${nextMonthKey}-01`;

  const [entries, grouped] = await Promise.all([
    prisma.calendarEntry.findMany({
      where: view === "list" ? undefined : {
        date: { lt: rangeEnd },
        OR: [{ endDate: null, date: { gte: rangeStart } }, { endDate: { gte: rangeStart } }],
      },
      select: {
        id: true,
        title: true,
        note: true,
        date: true,
        endDate: true,
        startTime: true,
        endTime: true,
        color: true,
      },
      orderBy: [{ date: "asc" }, { startTime: "asc" }, { createdAt: "asc" }],
    }),
    prisma.item.groupBy({ by: ["type"], _count: { _all: true } }),
  ]);

  const counts: Counts = { ALL: 0, NOTE: 0, TASK: 0 };
  for (const group of grouped) {
    counts[group.type] = group._count._all;
    counts.ALL += group._count._all;
  }

  return (
    <div className="min-h-screen">
      <Nav counts={counts} />
      <div className="lg:pl-60">
        <CalendarView month={month} year={year} startYear={startYear} view={view} entries={entries} />
      </div>
    </div>
  );
}
