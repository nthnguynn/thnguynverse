"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import type { ItemType } from "@prisma/client";

export async function createFolder(
  name: string,
  type: ItemType,
  parentId: string | null,
): Promise<void> {
  const clean = name.trim();
  if (!clean) return;
  await prisma.folder.create({
    data: { name: clean, type, parentId: parentId || null },
  });
  revalidatePath("/notes");
}

export async function renameFolder(id: string, name: string): Promise<void> {
  const clean = name.trim();
  if (!clean) return;
  await prisma.folder.update({ where: { id }, data: { name: clean } });
  revalidatePath("/notes");
}

export async function deleteFolder(id: string): Promise<void> {
  // Xóa thư mục -> các thư mục con bị xóa theo (cascade),
  // các mục bên trong KHÔNG bị xóa, chỉ bị bỏ khỏi thư mục (folderId = null).
  await prisma.folder.delete({ where: { id } });
  revalidatePath("/notes");
}
