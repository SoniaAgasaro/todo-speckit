/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import bcrypt from "bcryptjs";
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

function profileBody(overrides = {}) {
  return {
    fName: "Jane",
    lName: "Doe",
    email: "jdoe@example.com",
    username: "jdoe",
    ...overrides,
  };
}

describe("Feature 4 — User Profile Management", () => {
  describe("US-4.2 — Edit profile", () => {
    it("User saves profile changes", async () => {
      const user = await registerUser();
      const before = await db.user.unscoped().findByPk(user.user.userId);
      const response = await request(app)
        .put(`/todo/users/${user.user.userId}`)
        .set(user.authHeader)
        .send(profileBody({
          fName: "Janet",
          lName: "Smith",
          email: "janet@example.com",
          username: "JanetD",
          role: "admin",
        }));

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: user.user.userId,
        fName: "Janet",
        lName: "Smith",
        email: "janet@example.com",
        username: "janetd",
        role: "worker",
      });
      expect(response.body.password).toBeUndefined();

      const stored = await db.user.unscoped().findByPk(user.user.userId);
      expect(stored.fName).toBe("Janet");
      expect(stored.username).toBe("janetd");
      expect(stored.password).toBe(before.password);
      expect(stored.role).toBe("worker");

      const withPassword = await request(app)
        .put(`/todo/users/${user.user.userId}`)
        .set(user.authHeader)
        .send(profileBody({
          fName: "Janet",
          lName: "Smith",
          email: "janet@example.com",
          username: "janetd",
          password: "newpassword123",
        }));

      expect(withPassword.status).toBe(200);
      expect(withPassword.body.password).toBeUndefined();
      const updated = await db.user.unscoped().findByPk(user.user.userId);
      expect(updated.password).not.toBe(before.password);
      expect(await bcrypt.compare("newpassword123", updated.password)).toBe(true);
    });

    it("User fetches their own profile", async () => {
      const user = await registerUser();
      const response = await request(app)
        .get(`/todo/users/${user.user.userId}`)
        .set(user.authHeader);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: user.user.userId,
        fName: "Jane",
        lName: "Doe",
        email: "jdoe@example.com",
        username: "jdoe",
        role: "worker",
      });
      expect(response.body.password).toBeUndefined();
    });

    it("User attempts to fetch another user's profile", async () => {
      const userA = await registerUser();
      const userB = await registerUser({
        fName: "John",
        lName: "Smith",
        email: "b@example.com",
        username: "userb",
      });
      const response = await request(app)
        .get(`/todo/users/${userB.user.userId}`)
        .set(userA.authHeader);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        message: `User with id=${userB.user.userId} not found.`,
      });
    });

    it("User attempts to update another user's profile", async () => {
      const userA = await registerUser();
      const userB = await registerUser({
        fName: "John",
        lName: "Smith",
        email: "b@example.com",
        username: "userb",
      });
      const response = await request(app)
        .put(`/todo/users/${userB.user.userId}`)
        .set(userA.authHeader)
        .send(profileBody({ fName: "Hijacked", email: "hacked@example.com", username: "hacked" }));

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        message: `User with id=${userB.user.userId} not found.`,
      });

      const stored = await db.user.findByPk(userB.user.userId);
      expect(stored.fName).toBe("John");
      expect(stored.email).toBe("b@example.com");
      expect(stored.username).toBe("userb");
    });

    it("Unauthenticated profile API request", async () => {
      const response = await request(app).get("/todo/users/1");

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: "Unauthorized!" });
    });

    it("Profile update rejects a password that is too short", async () => {
      const user = await registerUser();
      const before = await db.user.unscoped().findByPk(user.user.userId);
      const response = await request(app)
        .put(`/todo/users/${user.user.userId}`)
        .set(user.authHeader)
        .send({ password: "short" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Password must be at least 8 characters." });
      expect((await db.user.unscoped().findByPk(user.user.userId)).password).toBe(before.password);
    });

    it("Profile update rejects missing required fields", async () => {
      const user = await registerUser();
      const response = await request(app)
        .put(`/todo/users/${user.user.userId}`)
        .set(user.authHeader)
        .send({
          lName: "Doe",
          email: "jdoe@example.com",
          username: "jdoe",
        });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "First name is required." });

      const stored = await db.user.findByPk(user.user.userId);
      expect(stored.fName).toBe("Jane");
    });

    it("Profile update rejects a duplicate username", async () => {
      const userA = await registerUser();
      const userB = await registerUser({
        fName: "John",
        lName: "Smith",
        email: "b@example.com",
        username: "userb",
      });
      const response = await request(app)
        .put(`/todo/users/${userA.user.userId}`)
        .set(userA.authHeader)
        .send(profileBody({ username: "userb" }));

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Username is already taken." });

      const storedA = await db.user.findByPk(userA.user.userId);
      const storedB = await db.user.findByPk(userB.user.userId);
      expect(storedA.username).toBe("jdoe");
      expect(storedB.username).toBe("userb");
    });

    it("Profile update rejects a duplicate email", async () => {
      const userA = await registerUser();
      const userB = await registerUser({
        fName: "John",
        lName: "Smith",
        email: "b@example.com",
        username: "userb",
      });
      const response = await request(app)
        .put(`/todo/users/${userA.user.userId}`)
        .set(userA.authHeader)
        .send(profileBody({ email: "b@example.com" }));

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Email is already registered." });

      const storedB = await db.user.findByPk(userB.user.userId);
      expect(storedB.email).toBe("b@example.com");
      expect((await db.user.findByPk(userA.user.userId)).email).toBe("jdoe@example.com");
    });

    it("Unauthenticated profile update API request", async () => {
      const response = await request(app).put("/todo/users/1").send(profileBody());

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: "Unauthorized!" });
    });
  });
});
