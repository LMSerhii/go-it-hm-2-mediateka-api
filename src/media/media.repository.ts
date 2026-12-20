import type { Prisma } from "../../generated/prisma/client.ts";
import { prisma } from "../db/prisma.ts";
import type { ListMediaQuery } from "./media.schema.ts";

export const mediaSelect = {
  id: true,
  title: true,
  type: true,
  status: true,
  rating: true,
  completedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.MediaItemSelect;

export type MediaItem = Prisma.MediaItemGetPayload<{
  select: typeof mediaSelect;
}>;

const NEWEST_FIRST: Prisma.MediaItemOrderByWithRelationInput[] = [
  { createdAt: "desc" },
  { id: "desc" },
];

export async function list(
  userId: number,
  { type, status, sort, order = "desc", page, perPage }: ListMediaQuery,
): Promise<{ items: MediaItem[]; totalItems: number }> {
  const where = { userId, type, status };
  const [items, totalItems] = await Promise.all([
    prisma.mediaItem.findMany({
      where,
      select: mediaSelect,
      orderBy:
        sort === "rating"
          ? [{ rating: { sort: order, nulls: "last" } }, ...NEWEST_FIRST]
          : NEWEST_FIRST,
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.mediaItem.count({ where }),
  ]);
  return { items, totalItems };
}
