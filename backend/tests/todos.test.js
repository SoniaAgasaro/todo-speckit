/**
 * Feature 3 — Todo List Item Management
 * Spec: features/feature-3-todo-list-item-management.md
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

async function createList(authHeader, name) {
  return request(app).post("/todo/lists").set(authHeader).send({ name });
}

async function createTodo(authHeader, listId, title, extra = {}) {
  return request(app)
    .post(`/todo/lists/${listId}/todos`)
    .set(authHeader)
    .send({ title, ...extra });
}

describe("Feature 3 — Todo List Item Management", () => {
  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");
      const response = await createTodo(user.authHeader, list.body.id, "  Buy milk  ");

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        title: "Buy milk",
        completed: false,
        userId: user.user.userId,
        listId: list.body.id,
      });
      expect(response.body.id).toEqual(expect.any(Number));
    });

    it("User adds a todo with an empty title", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");

      for (const title of ["", "   "]) {
        const response = await createTodo(user.authHeader, list.body.id, title);
        expect(response.status).toBe(400);
        expect(response.body).toEqual({ message: "Todo title is required." });
      }

      const tooLong = await createTodo(user.authHeader, list.body.id, "a".repeat(256));
      expect(tooLong.status).toBe(400);
      expect(tooLong.body).toEqual({ message: "Todo title must be 255 characters or fewer." });
      expect(await db.todo.count()).toBe(0);
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("User only sees their own todos when opening items", async () => {
      const userA = await registerUser();
      const userB = await registerUser({
        fName: "John",
        lName: "Smith",
        email: "jsmith@example.com",
        username: "jsmith",
      });
      const listA = await createList(userA.authHeader, "Work");
      const listB = await createList(userB.authHeader, "Work");

      await createTodo(userA.authHeader, listA.body.id, "My task");
      await createTodo(userA.authHeader, listA.body.id, "Another task");
      const completed = await createTodo(userA.authHeader, listA.body.id, "Done task");
      await request(app)
        .put(`/todo/todos/${completed.body.id}`)
        .set(userA.authHeader)
        .send({ completed: true });
      await createTodo(userB.authHeader, listB.body.id, "Their task");

      const response = await request(app)
        .get(`/todo/lists/${listA.body.id}/todos`)
        .set(userA.authHeader);

      expect(response.status).toBe(200);
      expect(response.body.map((todo) => todo.title)).toEqual([
        "My task",
        "Another task",
        "Done task",
      ]);
      expect(response.body.every((todo) => todo.userId === userA.user.userId)).toBe(true);
      expect(response.body.some((todo) => todo.title === "Their task")).toBe(false);
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");
      const created = await createTodo(user.authHeader, list.body.id, "Buy milk");
      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(user.authHeader)
        .send({ completed: true });

      expect(response.status).toBe(200);
      expect(response.body.completed).toBe(true);
      expect(response.body.title).toBe("Buy milk");

      const eggs = await createTodo(user.authHeader, list.body.id, "Buy eggs");
      const listed = await request(app)
        .get(`/todo/lists/${list.body.id}/todos`)
        .set(user.authHeader);

      expect(listed.body.map((todo) => todo.title)).toEqual(["Buy eggs", "Buy milk"]);
      expect(eggs.body.completed).toBe(false);
    });

    it("User marks a completed todo as incomplete", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");
      const created = await createTodo(user.authHeader, list.body.id, "Buy milk");
      await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(user.authHeader)
        .send({ completed: true });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(user.authHeader)
        .send({ completed: false });

      expect(response.status).toBe(200);
      expect(response.body.completed).toBe(false);
      expect(response.body.title).toBe("Buy milk");
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");
      const created = await createTodo(user.authHeader, list.body.id, "Buy milk");
      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(user.authHeader)
        .send({ title: "  Buy oat milk  " });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: created.body.id,
        title: "Buy oat milk",
        listId: list.body.id,
        userId: user.user.userId,
      });
    });

    it("User deletes a todo", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");
      const created = await createTodo(user.authHeader, list.body.id, "Buy milk");
      const response = await request(app)
        .delete(`/todo/todos/${created.body.id}`)
        .set(user.authHeader);

      expect(response.status).toBe(200);
      expect(await db.todo.findByPk(created.body.id)).toBeNull();

      const listed = await request(app)
        .get(`/todo/lists/${list.body.id}/todos`)
        .set(user.authHeader);
      expect(listed.body).toEqual([]);
    });
  });

  describe("US-3.5 — Private items only", () => {
    it("User cannot read todos in another user's list", async () => {
      const userA = await registerUser();
      const userB = await registerUser({
        fName: "John",
        lName: "Smith",
        email: "jsmith@example.com",
        username: "jsmith",
      });
      const list = await createList(userB.authHeader, "Secret");
      await createTodo(userB.authHeader, list.body.id, "Hidden task");

      const response = await request(app)
        .get(`/todo/lists/${list.body.id}/todos`)
        .set(userA.authHeader);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `List with id=${list.body.id} not found.` });
      expect(JSON.stringify(response.body)).not.toContain("Hidden task");
    });

    it("User attempts to add a todo to another user's list", async () => {
      const userA = await registerUser();
      const userB = await registerUser({
        fName: "John",
        lName: "Smith",
        email: "jsmith@example.com",
        username: "jsmith",
      });
      const list = await createList(userB.authHeader, "Secret");

      const response = await createTodo(userA.authHeader, list.body.id, "Intruder task");

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `List with id=${list.body.id} not found.` });
      expect(await db.todo.count({ where: { listId: list.body.id } })).toBe(0);
    });

    it("User attempts to rename another user's todo", async () => {
      const userA = await registerUser();
      const userB = await registerUser({
        fName: "John",
        lName: "Smith",
        email: "jsmith@example.com",
        username: "jsmith",
      });
      const list = await createList(userB.authHeader, "Secret");
      const created = await createTodo(userB.authHeader, list.body.id, "Hidden task");

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(userA.authHeader)
        .send({ title: "Hijacked" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `Todo with id=${created.body.id} not found.` });

      const stored = await db.todo.findByPk(created.body.id);
      expect(stored.title).toBe("Hidden task");
      expect(stored.userId).toBe(userB.user.userId);
    });

    it("User attempts to delete another user's todo", async () => {
      const userA = await registerUser();
      const userB = await registerUser({
        fName: "John",
        lName: "Smith",
        email: "jsmith@example.com",
        username: "jsmith",
      });
      const list = await createList(userB.authHeader, "Secret");
      const created = await createTodo(userB.authHeader, list.body.id, "Hidden task");

      const response = await request(app)
        .delete(`/todo/todos/${created.body.id}`)
        .set(userA.authHeader);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `Todo with id=${created.body.id} not found.` });
      expect(await db.todo.findByPk(created.body.id)).not.toBeNull();
    });

    it("Client cannot assign a todo to another user on create", async () => {
      const userA = await registerUser();
      const list = await createList(userA.authHeader, "Groceries");
      const response = await createTodo(userA.authHeader, list.body.id, "Buy milk", {
        userId: 999,
        listId: 12345,
        completed: true,
      });

      expect(response.status).toBe(201);
      expect(response.body.userId).toBe(userA.user.userId);
      expect(response.body.userId).not.toBe(999);
      expect(response.body.listId).toBe(list.body.id);
      expect(response.body.completed).toBe(false);

      const stored = await db.todo.findByPk(response.body.id);
      expect(stored.userId).toBe(userA.user.userId);
      expect(stored.listId).toBe(list.body.id);
    });

    it("Unauthenticated API request for todos", async () => {
      const response = await request(app).get("/todo/lists/1/todos");

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: "Unauthorized!" });
    });
  });

  describe("US-3.6 — Lists carry their items", () => {
    it("Deleting a list removes its todos", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");
      await createTodo(user.authHeader, list.body.id, "Buy milk");
      await createTodo(user.authHeader, list.body.id, "Buy eggs");

      const deleted = await request(app)
        .delete(`/todo/lists/${list.body.id}`)
        .set(user.authHeader);

      expect(deleted.status).toBe(200);
      expect(await db.todo.count({ where: { listId: list.body.id } })).toBe(0);
      expect(await db.list.findByPk(list.body.id)).toBeNull();

      const again = await request(app)
        .get(`/todo/lists/${list.body.id}/todos`)
        .set(user.authHeader);

      expect(again.status).toBe(404);
      expect(again.body).toEqual({ message: `List with id=${list.body.id} not found.` });
    });
  });
});

/**
 * Feature 5 — Todo Due Date
 * Spec: features/feature-5-todo-due-date.md
 */
function localIsoDate(offsetDays) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

describe("Feature 5 — Todo Due Date", () => {
  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");
      const response = await createTodo(user.authHeader, list.body.id, "Buy milk", {
        dueDate: "2026-07-15",
      });

      expect(response.status).toBe(201);
      expect(response.body.dueDate).toBe("2026-07-15");
      expect(response.body).toMatchObject({
        title: "Buy milk",
        completed: false,
        userId: user.user.userId,
        listId: list.body.id,
      });

      const stored = await db.todo.findByPk(response.body.id);
      expect(stored.dueDate).toBe("2026-07-15");
    });

    it("User adds a todo without a due date", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");
      const omitted = await createTodo(user.authHeader, list.body.id, "Buy milk");
      const cleared = await createTodo(user.authHeader, list.body.id, "Buy eggs", {
        dueDate: null,
      });
      const empty = await createTodo(user.authHeader, list.body.id, "Buy bread", {
        dueDate: "",
      });

      expect(omitted.status).toBe(201);
      expect(omitted.body.dueDate).toBeNull();
      expect(cleared.status).toBe(201);
      expect(cleared.body.dueDate).toBeNull();
      expect(empty.status).toBe(201);
      expect(empty.body.dueDate).toBeNull();
      expect((await db.todo.findByPk(omitted.body.id)).dueDate).toBeNull();
    });

    it("API rejects an invalid due date on create", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");

      for (const dueDate of ["not-a-date", "2026-02-31", "2026-99-99"]) {
        const response = await createTodo(user.authHeader, list.body.id, "Task", { dueDate });
        expect(response.status).toBe(400);
        expect(response.body).toEqual({
          message: "Due date must be a valid date in YYYY-MM-DD format.",
        });
      }

      expect(await db.todo.count()).toBe(0);
    });

    it("Past, today, and future due dates are stored as calendar dates", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");
      const dates = [localIsoDate(-1), localIsoDate(0), localIsoDate(1)];

      for (const dueDate of dates) {
        const response = await createTodo(user.authHeader, list.body.id, dueDate, { dueDate });
        expect(response.status).toBe(201);
        expect(response.body.dueDate).toBe(dueDate);
        expect((await db.todo.findByPk(response.body.id)).dueDate).toBe(dueDate);
      }
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");
      const created = await createTodo(user.authHeader, list.body.id, "Buy milk");
      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(user.authHeader)
        .send({ dueDate: "2026-07-20" });

      expect(response.status).toBe(200);
      expect(response.body.dueDate).toBe("2026-07-20");
      expect(response.body.title).toBe("Buy milk");

      const renamed = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(user.authHeader)
        .send({ title: "Buy oat milk" });

      expect(renamed.status).toBe(200);
      expect(renamed.body.dueDate).toBe("2026-07-20");
      expect(renamed.body.title).toBe("Buy oat milk");
    });

    it("User clears a due date when editing a todo", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");
      const created = await createTodo(user.authHeader, list.body.id, "Buy milk", {
        dueDate: "2026-07-20",
      });
      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(user.authHeader)
        .send({ dueDate: null });

      expect(response.status).toBe(200);
      expect(response.body.dueDate).toBeNull();
      expect((await db.todo.findByPk(created.body.id)).dueDate).toBeNull();
    });

    it("API rejects an invalid due date on update", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");
      const created = await createTodo(user.authHeader, list.body.id, "Buy milk", {
        dueDate: "2026-07-15",
      });
      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(user.authHeader)
        .send({ dueDate: "2026-99-99" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        message: "Due date must be a valid date in YYYY-MM-DD format.",
      });
      expect((await db.todo.findByPk(created.body.id)).dueDate).toBe("2026-07-15");
    });

    it("User cannot set due date on another user's todo", async () => {
      const userA = await registerUser();
      const userB = await registerUser({
        fName: "John",
        lName: "Smith",
        email: "jsmith@example.com",
        username: "jsmith",
      });
      const listB = await createList(userB.authHeader, "Work");
      const todoB = await createTodo(userB.authHeader, listB.body.id, "Buy milk", {
        dueDate: "2026-08-01",
      });
      const response = await request(app)
        .put(`/todo/todos/${todoB.body.id}`)
        .set(userA.authHeader)
        .send({ dueDate: "2026-07-15" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `Todo with id=${todoB.body.id} not found.` });
      expect((await db.todo.findByPk(todoB.body.id)).dueDate).toBe("2026-08-01");
    });
  });

  describe("US-5.4 — Spot overdue todos", () => {
    it("Due dates do not change todo sort order", async () => {
      const user = await registerUser();
      const list = await createList(user.authHeader, "Groceries");
      const first = await createTodo(user.authHeader, list.body.id, "Later deadline", {
        dueDate: localIsoDate(10),
      });
      const second = await createTodo(user.authHeader, list.body.id, "Earlier deadline", {
        dueDate: localIsoDate(-10),
      });
      await request(app)
        .put(`/todo/todos/${second.body.id}`)
        .set(user.authHeader)
        .send({ completed: true });

      const listed = await request(app)
        .get(`/todo/lists/${list.body.id}/todos`)
        .set(user.authHeader);

      expect(listed.status).toBe(200);
      expect(listed.body.map((todo) => todo.title)).toEqual(["Later deadline", "Earlier deadline"]);
      expect(listed.body[0].dueDate).toBe(first.body.dueDate);
      expect(listed.body[1].completed).toBe(true);
      expect(listed.body[1].dueDate).toBe(second.body.dueDate);
    });
  });
});
