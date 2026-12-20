import createError from "http-errors";
import { Prisma } from "../../generated/prisma/client.ts";
import { prisma } from "../db/prisma.ts";
import { applyCompletionRule } from "./completion-rule.ts";
import * as mediaRepository from "./media.repository.ts";
import { mediaSelect, type MediaItem } from "./media.repository.ts";
import type {
  CreateMediaInput,
  ListMediaQuery,
  UpdateMediaInput,
} from "./media.schema.ts";

const MEDIA_NOT_FOUND = "Media item not found";

type MediaPage = {
  items: MediaItem[];
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
};

export async function list(
  userId: number,
  { type, status, sort, order, page, perPage }: ListMediaQuery,
): Promise<MediaPage> {
  const { items, totalItems } = await mediaRepository.list(userId, {
    type,
    status,
    sort,
    order,
    page,
    perPage,
  });
  return {
    items,
    page,
    perPage,
    totalItems,
    totalPages: Math.ceil(totalItems / perPage),
  };
}

export async function getById(userId: number, id: number): Promise<MediaItem> {
  const item = await prisma.mediaItem.findFirst({
    where: { id, userId },
    select: mediaSelect,
  });
  if (item === null) {
    throw createError(404, MEDIA_NOT_FOUND);
  }
  return item;
}

export async function create(
  userId: number,
  input: CreateMediaInput,
): Promise<MediaItem> {
  const now = new Date();
  const state = applyCompletionRule(null, input, now);
  return prisma.mediaItem.create({
    data: {
      title: input.title,
      type: input.type,
      ...state,
      userId,
      createdAt: now,
    },
    select: mediaSelect,
  });
}

export async function update(
  userId: number,
  id: number,
  input: UpdateMediaInput,
): Promise<MediaItem> {
  const current = await getById(userId, id);
  const state = applyCompletionRule(current, input, new Date());
  try {
    return await prisma.mediaItem.update({
      where: { id, userId },
      data: { title: input.title, type: input.type, ...state },
      select: mediaSelect,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw createError(404, MEDIA_NOT_FOUND);
    }
    throw error;
  }
}

export async function remove(userId: number, id: number): Promise<void> {
  const { count } = await prisma.mediaItem.deleteMany({
    where: { id, userId },
  });
  if (count === 0) {
    throw createError(404, MEDIA_NOT_FOUND);
  }
}
