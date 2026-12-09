import { prisma } from "@/lib/prisma";
import type { ItemType, Prisma } from "@prisma/client";
import { ComposerModal } from "@/components/ComposerModal";
import { NotesBoard } from "@/components/NotesBoard";
import { FilterBar } from "@/components/FilterBar";
import { FolderBar } from "@/components/FolderBar";
import { Nav, type Counts } from "@/components/Nav";
import type { FolderDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

type SearchParams = {
  type?: string;
  q?: string;
  tag?: string;
  folder?: string;
};

const VALID_TYPES = ["NOTE", "TASK"] as const;

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const typeFilter = VALID_TYPES.includes(sp.type as (typeof VALID_TYPES)[number])
    ? (sp.type as ItemType)
    : undefined;
  const q = sp.q?.trim() || undefined;
  const tag = sp.tag?.trim() || undefined;
  const folder = sp.folder?.trim() || undefined;

  const where: Prisma.ItemWhereInput = {
    ...(typeFilter ? { type: typeFilter } : {}),
    ...(folder ? { folderId: folder } : {}),
    ...(tag ? { tags: { has: tag } } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { content: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [items, grouped, folders] = await Promise.all([
    prisma.item.findMany({
      where,
      include: {
        attachments: true,
        folder: { select: { id: true, name: true } },
      },
      orderBy: [
        { pinned: "desc" },
        { order: "desc" },
        { createdAt: "desc" },
      ],
    }),
    prisma.item.groupBy({ by: ["type"], _count: { _all: true } }),
    prisma.folder.findMany({
      select: { id: true, name: true, type: true, parentId: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const counts: Counts = { ALL: 0, NOTE: 0, TASK: 0 };
  for (const g of grouped) {
    counts[g.type] = g._count._all;
    counts.ALL += g._count._all;
  }

  const folderDTOs: FolderDTO[] = folders;
  const typeFolders = typeFilter
    ? folderDTOs.filter((f) => f.type === typeFilter)
    : [];

  return (
    <div className="min-h-screen">
      <Nav counts={counts} />

      <div className="lg:pl-60">
        <main className="w-full px-4 py-6 sm:px-6">
          <div className="mb-6 flex flex-col gap-4">
            <div className="flex justify-end">
              <div className="w-full sm:w-72">
                <FilterBar q={q} tag={tag} />
              </div>
            </div>
            {typeFilter && (
              <FolderBar
                folders={typeFolders}
                type={typeFilter}
                activeFolderId={folder}
              />
            )}
          </div>

          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-edge py-20 text-center text-fg-faint">
              {q || tag || folder || typeFilter
                ? "Không có mục nào ở đây."
                : "Chưa có gì cả. Bấm nút ＋ để thêm ✍️"}
            </div>
          ) : (
            <NotesBoard items={items} folders={folderDTOs} />
          )}
        </main>
      </div>

      <ComposerModal
        folders={folderDTOs}
        defaultType={typeFilter}
        defaultFolderId={folder}
      />
    </div>
  );
}
