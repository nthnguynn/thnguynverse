import { prisma } from "@/lib/prisma";
import { Nav, type Counts } from "@/components/Nav";

export const dynamic = "force-dynamic";

const MONII_URL = "https://monii.thnguyn.online";

export default async function MoniiPage() {
  const grouped = await prisma.item.groupBy({
    by: ["type"],
    _count: { _all: true },
  });

  const counts: Counts = { ALL: 0, NOTE: 0, TASK: 0 };
  for (const g of grouped) {
    counts[g.type] = g._count._all;
    counts.ALL += g._count._all;
  }

  return (
    <div className="min-h-screen">
      <Nav counts={counts} />

      <div className="lg:pl-60">
        <main className="h-[calc(100dvh-61px)] w-full lg:h-[100dvh]">
          <iframe
            src={MONII_URL}
            title="Monii"
            className="h-full w-full border-0"
            allow="clipboard-write; fullscreen"
          />
        </main>
      </div>
    </div>
  );
}
