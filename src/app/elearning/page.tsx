import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Nav, type Counts } from "@/components/Nav";

export const dynamic = "force-dynamic";

const ELEARNING_URL = "https://elearningsfl.tnu.edu.vn/";

export default async function ElearningPage() {
  const grouped = await prisma.item.groupBy({
    by: ["type"],
    _count: { _all: true },
  });

  const counts: Counts = { ALL: 0, NOTE: 0, TASK: 0 };
  for (const group of grouped) {
    counts[group.type] = group._count._all;
    counts.ALL += group._count._all;
  }

  return (
    <div className="min-h-screen">
      <Nav counts={counts} />

      <div className="lg:pl-60">
        <main className="relative h-[calc(100dvh-61px)] w-full lg:h-[100dvh]">
          <iframe
            src={ELEARNING_URL}
            title="E-learning SFL-TNU"
            className="h-full w-full border-0 bg-white"
            allow="clipboard-read; clipboard-write; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
          />
          <Link
            href={ELEARNING_URL}
            target="_blank"
            rel="noreferrer"
            className="absolute right-4 top-4 rounded-xl border border-edge bg-surface/90 px-3 py-2 text-xs font-semibold text-fg-muted shadow-lg backdrop-blur transition hover:border-edge-strong hover:text-accent-soft"
          >
            Mở tab mới ↗
          </Link>
        </main>
      </div>
    </div>
  );
}
