/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { registerUser, resetAuthTables, syncTestDatabase } from "./helpers.js";

beforeAll(async () => {
  await syncTestDatabase();
});

afterAll(async () => {
  await db.sequelize.close();
});

beforeEach(async () => {
  await resetAuthTables();
});

async function createList(authHeader, name, extra = {}) {
  return request(app).post("/todo/lists").set(authHeader).send({ name, ...extra });
}

describe("Feature 2 — Todo List Management", () => {
  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      const user = await registerUser();
      const response = await createList(user.authHeader, "  Groceries  ");

      expect(response.status).toBe(201);
      expect(response.body.id).toEqual(expect.any(Number));
      expect(response.body.name).toBe("Groceries");
      expect(response.body.userId).toBe(user.user.userId);
      expect(response.body.createdAt).toEqual(expect.any(String));
      expect(response.body.updatedAt).toEqual(expect.any(String));
    });

    it("User creates a list with an empty name", async () => {
      const user = await registerUser();

      for (const name of ["", "   "]) {
        const response = await createList(user.authHeader, name);

        expect(response.status).toBe(400);
        expect(response.body).toEqual({ message: "List name is required." });
      }

      expect(await db.list.count()).toBe(0);
    });

    it("User creates a list with a name that is too long", async () => {
      const user = await registerUser();
      const response = await createList(user.authHeader, "a".repeat(101));

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        message: "List name must be 100 characters or fewer.",
      });
      expect(await db.list.count()).toBe(0);
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      const user = await registerUser();

      await createList(user.authHeader, "Work");
      await createList(user.authHeader, "Personal");

      const response = await request(app).get("/todo/lists").set(user.authHeader);

      expect(response.status).toBe(200);
      expect(response.body.map((list) => list.name)).toEqual(["Personal", "Work"]);
      expect(response.body.every((list) => list.userId === user.user.userId)).toBe(true);
    });

    it("User cannot see another user's lists", async () => {
      const userA = await registerUser();
      const userB = await registerUser({
        fName: "John",
        lName: "Smith",
        email: "jsmith@example.com",
        username: "jsmith",
      });

      await createList(userA.authHeader, "Work");
      await createList(userB.authHeader, "Secret Project");

      const response = await request(app).get("/todo/lists").set(userA.authHeader);

      expect(response.status).toBe(200);
      expect(response.body.map((list) => list.name)).toEqual(["Work"]);
      expect(response.body.every((list) => list.userId === userA.user.userId)).toBe(true);
      expect(response.body.some((list) => list.name === "Secret Project")).toBe(false);
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      const user = await registerUser();
      const created = await createList(user.authHeader, "Groceries");
      const response = await request(app)
        .put(`/todo/lists/${created.body.id}`)
        .set(user.authHeader)
        .send({ name: "  Shopping  " });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: created.body.id,
        name: "Shopping",
        userId: user.user.userId,
      });

      const lists = await request(app).get("/todo/lists").set(user.authHeader);
      expect(lists.body.map((list) => list.name)).toEqual(["Shopping"]);
    });

    it("User deletes a list", async () => {
      const user = await registerUser();
      const created = await createList(user.authHeader, "Groceries");
      const response = await request(app)
        .delete(`/todo/lists/${created.body.id}`)
        .set(user.authHeader);

      expect(response.status).toBe(200);

      const lists = await request(app).get("/todo/lists").set(user.authHeader);
      expect(lists.body).toEqual([]);
      expect(await db.list.findByPk(created.body.id)).toBeNull();
    });
  });

  describe("US-2.5 — Private lists only", () => {
    it("User attempts to rename another user's list", async () => {
      const userA = await registerUser();
      const userB = await registerUser({
        fName: "John",
        lName: "Smith",
        email: "jsmith@example.com",
        username: "jsmith",
      });
      const created = await createList(userB.authHeader, "Secret Project");
      const response = await request(app)
        .put(`/todo/lists/${created.body.id}`)
        .set(userA.authHeader)
        .send({ name: "Hijacked" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        message: `List with id=${created.body.id} not found.`,
      });

      const stored = await db.list.findByPk(created.body.id);
      expect(stored.name).toBe("Secret Project");
      expect(stored.userId).toBe(userB.user.userId);
    });

    it("User attempts to delete another user's list", async () => {
      const userA = await registerUser();
      const userB = await registerUser({
        fName: "John",
        lName: "Smith",
        email: "jsmith@example.com",
        username: "jsmith",
      });
      const created = await createList(userB.authHeader, "Secret Project");
      const response = await request(app)
        .delete(`/todo/lists/${created.body.id}`)
        .set(userA.authHeader);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        message: `List with id=${created.body.id} not found.`,
      });
      expect(await db.list.findByPk(created.body.id)).not.toBeNull();
    });

    it("Client cannot assign a list to another user on create", async () => {
      const userA = await registerUser();
      const response = await createList(userA.authHeader, "Groceries", { userId: 999 });

      expect(response.status).toBe(201);
      expect(response.body.userId).toBe(userA.user.userId);
      expect(response.body.userId).not.toBe(999);

      const stored = await db.list.findByPk(response.body.id);
      expect(stored.userId).toBe(userA.user.userId);
    });

    it("Unauthenticated API request to lists", async () => {
      const response = await request(app).get("/todo/lists");

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: "Unauthorized!" });
    });
  });
});
