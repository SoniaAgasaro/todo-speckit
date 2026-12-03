import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleListOrNull, getAccessibleTodoOrNull } from "../authorization/authorization.js";

const TITLE_REQUIRED = "Todo title is required.";
const TITLE_TOO_LONG = "Todo title must be 255 characters or fewer.";
const DUE_DATE_INVALID = "Due date must be a valid date in YYYY-MM-DD format.";
const MAX_TITLE_LENGTH = 255;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const todos = {};

function readTitle(value) {
  if (typeof value !== "string") {
    return { error: TITLE_REQUIRED };
  }

  const title = value.trim();

  if (!title) {
    return { error: TITLE_REQUIRED };
  }

  if (title.length > MAX_TITLE_LENGTH) {
    return { error: TITLE_TOO_LONG };
  }

  return { title };
}

function readPositiveId(value) {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return null;
  }

  const id = Number(value);

  if (!Number.isSafeInteger(id)) {
    return null;
  }

  return id;
}

function isCalendarDate(value) {
  if (typeof value !== "string" || !DATE_ONLY_REGEX.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function readDueDate(value) {
  if (value === null || value === "") {
    return { dueDate: null };
  }

  if (!isCalendarDate(value)) {
    return { error: DUE_DATE_INVALID };
  }

  return { dueDate: value };
}

function readUpdate(body) {
  const source = body && typeof body === "object" ? body : {};
  const hasTitle = Object.prototype.hasOwnProperty.call(source, "title");
  const hasCompleted = Object.prototype.hasOwnProperty.call(source, "completed");
  const hasDueDate = Object.prototype.hasOwnProperty.call(source, "dueDate");

  if (!hasTitle && !hasCompleted && !hasDueDate) {
    return { error: TITLE_REQUIRED };
  }

  const patch = {};

  if (hasTitle) {
    const parsed = readTitle(source.title);

    if (parsed.error) {
      return parsed;
    }

    patch.title = parsed.title;
  }

  if (hasCompleted) {
    if (typeof source.completed !== "boolean") {
      return { error: "Completed must be true or false." };
    }

    patch.completed = source.completed;
  }

  if (hasDueDate) {
    const parsed = readDueDate(source.dueDate);

    if (parsed.error) {
      return parsed;
    }

    patch.dueDate = parsed.dueDate;
  }

  return { patch };
}

todos.findForList = async (req, res) => {
  const listId = readPositiveId(req.params.listId);

  if (listId === null) {
    return res.status(400).send({ message: "List id must be a number." });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);

    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    const rows = await db.todo.findAll({
      where: { listId: list.id, userId: req.user.id },
      order: [
        ["completed", "ASC"],
        ["createdAt", "ASC"],
      ],
    });

    return res.status(200).send(rows);
  } catch (error) {
    logger.error(`Failed to fetch todos: ${error.message}`);
    return res.status(500).send({ message: "Could not load todos." });
  }
};

todos.create = async (req, res) => {
  const listId = readPositiveId(req.params.listId);

  if (listId === null) {
    return res.status(400).send({ message: "List id must be a number." });
  }

  const parsed = readTitle(req.body?.title);

  if (parsed.error) {
    return res.status(400).send({ message: parsed.error });
  }

  let dueDate = null;

  if (req.body && Object.prototype.hasOwnProperty.call(req.body, "dueDate")) {
    const parsedDate = readDueDate(req.body.dueDate);

    if (parsedDate.error) {
      return res.status(400).send({ message: parsedDate.error });
    }

    dueDate = parsedDate.dueDate;
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);

    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    const todo = await db.todo.create({
      title: parsed.title,
      completed: false,
      dueDate,
      listId: list.id,
      userId: req.user.id,
    });

    return res.status(201).send(todo);
  } catch (error) {
    logger.error(`Failed to create todo: ${error.message}`);
    return res.status(500).send({ message: "Could not create the todo." });
  }
};

todos.update = async (req, res) => {
  const id = readPositiveId(req.params.id);

  if (id === null) {
    return res.status(400).send({ message: "Todo id must be a number." });
  }

  const parsed = readUpdate(req.body);

  if (parsed.error) {
    return res.status(400).send({ message: parsed.error });
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, id);

    if (!todo) {
      return res.status(404).send({ message: `Todo with id=${id} not found.` });
    }

    await todo.update(parsed.patch);
    return res.status(200).send(todo);
  } catch (error) {
    logger.error(`Failed to update todo: ${error.message}`);
    return res.status(500).send({ message: "Could not update the todo." });
  }
};

todos.destroy = async (req, res) => {
  const id = readPositiveId(req.params.id);

  if (id === null) {
    return res.status(400).send({ message: "Todo id must be a number." });
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, id);

    if (!todo) {
      return res.status(404).send({ message: `Todo with id=${id} not found.` });
    }

    await todo.destroy();
    return res.status(200).send({ message: "Todo deleted." });
  } catch (error) {
    logger.error(`Failed to delete todo: ${error.message}`);
    return res.status(500).send({ message: "Could not delete the todo." });
  }
};

export default todos;
