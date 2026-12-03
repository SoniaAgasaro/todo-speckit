/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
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

describe("Feature 1 — authenticate middleware", () => {
  describe("US-1.3 — Stay signed in across page loads", () => {
    it("API request includes session token", async () => {
      const { token, authHeader } = await registerUser();

      const response = await request(app).get("/todo/lists").set(authHeader);

      expect(authHeader.Authorization).toBe(`Bearer ${token}`);
      expect(response.status).toBe(200);
    });

    it("Protected API request succeeds with a valid session", async () => {
      const userA = await registerUser();
      const userB = await registerUser({
        fName: "John",
        lName: "Smith",
        email: "jsmith@example.com",
        username: "jsmith",
      });

      const response = await request(app).get("/todo/lists").set(userA.authHeader);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.every((list) => list.userId === userA.user.userId)).toBe(true);
      expect(response.body.some((list) => list.userId === userB.user.userId)).toBe(false);
    });

    it("Expired or invalid session token", async () => {
      const { user, token } = await registerUser();

      await db.session.update(
        { expirationDate: new Date(Date.now() - 60 * 1000) },
        { where: { userId: user.userId } },
      );

      const expired = await request(app)
        .get("/todo/lists")
        .set({ Authorization: `Bearer ${token}` });

      expect(expired.status).toBe(401);
      expect(expired.body.message).toMatch(/Unauthorized/i);

      const invalid = await request(app)
        .get("/todo/lists")
        .set({ Authorization: "Bearer not-a-real-token" });

      expect(invalid.status).toBe(401);
      expect(invalid.body.message).toMatch(/Unauthorized/i);
    });
  });

  describe("US-1.5 — Block unauthenticated access", () => {
    it("Unauthenticated user accesses a protected route", async () => {
      const response = await request(app).get("/todo/lists");

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: "Unauthorized!" });
    });
  });
});
