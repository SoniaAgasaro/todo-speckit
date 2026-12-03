import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleListOrNull } from "../authorization/authorization.js";

const NAME_REQUIRED = "List name is required.";
const NAME_TOO_LONG = "List name must be 100 characters or fewer.";
const MAX_NAME_LENGTH = 100;

const lists = {};

function readName(value) {
  if (typeof value !== "string") {
    return { error: NAME_REQUIRED };
  }

  const name = value.trim();

  if (!name) {
    return { error: NAME_REQUIRED };
  }

  if (name.length > MAX_NAME_LENGTH) {
    return { error: NAME_TOO_LONG };
  }

  return { name };
}

function readListId(value) {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return null;
  }

  const id = Number(value);

  if (!Number.isSafeInteger(id)) {
    return null;
  }

  return id;
}

function notFound(id) {
  return { message: `List with id=${id} not found.` };
}

lists.findAll = async (req, res) => {
  try {
    const rows = await db.list.findAll({
      where: { userId: req.user.id },
      order: [["name", "ASC"]],
    });

    return res.status(200).send(rows);
  } catch (error) {
    logger.error(`Failed to fetch lists: ${error.message}`);
    return res.status(500).send({ message: "Could not load lists." });
  }
};

lists.create = async (req, res) => {
  const parsed = readName(req.body?.name);

  if (parsed.error) {
    return res.status(400).send({ message: parsed.error });
  }

  try {
    const list = await db.list.create({
      name: parsed.name,
      userId: req.user.id,
    });

    return res.status(201).send(list);
  } catch (error) {
    logger.error(`Failed to create list: ${error.message}`);
    return res.status(500).send({ message: "Could not create the list." });
  }
};

lists.update = async (req, res) => {
  const id = readListId(req.params.listId);

  if (id === null) {
    return res.status(400).send({ message: "List id must be a number." });
  }

  const parsed = readName(req.body?.name);

  if (parsed.error) {
    return res.status(400).send({ message: parsed.error });
  }

  try {
    const list = await getAccessibleListOrNull(req, id);

    if (!list) {
      return res.status(404).send(notFound(id));
    }

    await list.update({ name: parsed.name });
    return res.status(200).send(list);
  } catch (error) {
    logger.error(`Failed to rename list: ${error.message}`);
    return res.status(500).send({ message: "Could not rename the list." });
  }
};

lists.destroy = async (req, res) => {
  const id = readListId(req.params.listId);

  if (id === null) {
    return res.status(400).send({ message: "List id must be a number." });
  }

  try {
    const list = await getAccessibleListOrNull(req, id);

    if (!list) {
      return res.status(404).send(notFound(id));
    }

    await list.destroy();
    return res.status(200).send({ message: "List deleted." });
  } catch (error) {
    logger.error(`Failed to delete list: ${error.message}`);
    return res.status(500).send({ message: "Could not delete the list." });
  }
};

export default lists;
