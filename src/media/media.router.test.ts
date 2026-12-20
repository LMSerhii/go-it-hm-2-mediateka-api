import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media sorted by rating", () => {
  async function titles(query: string): Promise<string[]> {
    const res = await agent.get(`/media?${query}`);
    expect(res.status).toBe(200);
    return (res.body as { items: { title: string }[] }).items.map(
      ({ title }) => title,
    );
  }

  beforeEach(async () => {
    const { id: userId } = await prisma.user.findFirstOrThrow();
    // Inserted out of date order, so that sorting by id gives a wrong result.
    await prisma.mediaItem.createMany({
      data: [
        { title: "Four new", rating: 4, createdAt: "2026-01-09T12:00:00Z" },
        { title: "Four old", rating: 4, createdAt: "2025-01-09T12:00:00Z" },
        { title: "Two", rating: 2, createdAt: "2026-01-05T12:00:00Z" },
        { title: "Unrated new", createdAt: "2026-01-08T12:00:00Z" },
        { title: "Unrated old", createdAt: "2026-01-02T12:00:00Z" },
      ].map((item) => ({
        ...item,
        type: "book" as const,
        status: item.rating ? ("completed" as const) : ("planned" as const),
        userId,
      })),
    });
  });

  it("puts the lowest rating first and unrated items last with order=asc", async () => {
    expect(await titles("sort=rating&order=asc")).toEqual([
      "Two",
      "Four new",
      "Four old",
      "Unrated new",
      "Unrated old",
    ]);
  });

  it.each(["sort=rating", "sort=rating&order=desc"])(
    "puts the highest rating first and unrated items last with %s",
    async (query) => {
      expect(await titles(query)).toEqual([
        "Four new",
        "Four old",
        "Two",
        "Unrated new",
        "Unrated old",
      ]);
    },
  );

  it("sorts the filtered list before dividing it into pages", async () => {
    const res = await agent.get(
      "/media?status=completed&sort=rating&order=asc&page=2&perPage=2",
    );

    expect(res.body).toMatchObject({
      items: [{ title: "Four old" }],
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("lists the newest items first when no item is rated", async () => {
    expect(await titles("status=planned&sort=rating")).toEqual([
      "Unrated new",
      "Unrated old",
    ]);
  });

  it.each([
    ["sort=title", "sort"],
    ["sort=rating&order=up", "order"],
    ["order=up", "order"],
  ])("rejects %s", async (query, field) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty(`errors.${field}`);
  });

  it("rejects order without sort", async () => {
    const res = await agent.get("/media?order=asc");

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      errors: { order: ["Order is allowed only with sort"] },
    });
  });
});

describe("GET /media filtered by type", () => {
  beforeEach(async () => {
    const { id: userId } = await prisma.user.findFirstOrThrow();
    await prisma.mediaItem.createMany({
      data: [
        { title: "Book 4", type: "book" as const, rating: 4 },
        { title: "Movie 3", type: "movie" as const, rating: 3 },
        { title: "Book 2", type: "book" as const, rating: 2 },
        { title: "Book 5", type: "book" as const, rating: 5 },
        { title: "Book planned", type: "book" as const },
        { title: "Game planned", type: "game" as const },
      ].map((item, index) => ({
        ...item,
        status: item.rating ? ("completed" as const) : ("planned" as const),
        createdAt: new Date(Date.UTC(2026, 0, index + 1)),
        userId,
      })),
    });
  });

  it("returns only the items of this type, newest first", async () => {
    const res = await agent.get("/media?type=book");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [
        { title: "Book planned" },
        { title: "Book 5" },
        { title: "Book 2" },
        { title: "Book 4" },
      ],
      totalItems: 4,
      totalPages: 1,
    });
  });

  it("works together with the status, sorting and pages", async () => {
    const res = await agent.get(
      "/media?type=book&status=completed&sort=rating&order=asc&page=2&perPage=2",
    );

    expect(res.body).toMatchObject({
      items: [{ title: "Book 5" }],
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("returns an empty list when no item matches", async () => {
    const res = await agent.get("/media?type=series");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [],
      totalItems: 0,
      totalPages: 0,
    });
  });

  it.each(["type=movie&type=series", "type=", "type=Book", "type=podcast"])(
    "rejects %s",
    async (query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.type");
    },
  );
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
