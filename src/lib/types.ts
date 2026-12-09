import type { ItemType } from "@prisma/client";

export type FolderDTO = {
  id: string;
  name: string;
  type: ItemType;
  parentId: string | null;
};
