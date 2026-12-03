import { Router } from "express";
import authRoutes from "./auth.routes.js";
import { authenticate } from "../authorization/authorization.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

router.use("/", authRoutes);

// Feature 1 US-1.3 calls GET /todo/lists to prove a valid session.
// List records themselves belong to Feature 2, so this returns no rows.
router.get("/lists", [authenticate], (_req, res) => {
  res.status(200).send([]);
});

export default router;
