import { Router } from "express";
import { authenticate } from "../authorization/authorization.js";
import listController from "../controllers/list.controller.js";

const router = Router();

router.get("/", [authenticate], listController.findAll);
router.post("/", [authenticate], listController.create);
router.put("/:listId", [authenticate], listController.update);
router.delete("/:listId", [authenticate], listController.destroy);

export default router;
