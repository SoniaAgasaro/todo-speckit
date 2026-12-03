import db from "../models/index.js";
import logger from "../config/logger.js";

export const authenticate = async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";

  if (!token) {
    return res.status(401).send({ message: "Unauthorized!" });
  }

  try {
    const session = await db.session.findOne({ where: { token } });

    if (!session || new Date(session.expirationDate).getTime() <= Date.now()) {
      return res.status(401).send({ message: "Unauthorized!" });
    }

    const user = await db.user.findByPk(session.userId);

    if (!user) {
      return res.status(401).send({ message: "Unauthorized!" });
    }

    req.user = {
      id: user.id,
      role: user.role,
      organizationId: null,
    };
    req.authSession = session;
    return next();
  } catch (error) {
    logger.error(`Authentication failed: ${error.message}`);
    return res.status(401).send({ message: "Unauthorized!" });
  }
};

export const getAccessibleListOrNull = async (req, listId) => {
  const row = await db.list.findOne({
    where: { id: listId, userId: req.user.id },
  });

  return row ?? null;
};

export const getAccessibleTodoOrNull = async (req, todoId) => {
  const row = await db.todo.findOne({
    where: { id: todoId, userId: req.user.id },
  });

  return row ?? null;
};

export const getAccessibleUserOrNull = async (req, userId) => {
  if (Number(userId) !== Number(req.user.id)) {
    return null;
  }

  const row = await db.user.findByPk(userId);
  return row ?? null;
};
