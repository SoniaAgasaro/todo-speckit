import bcrypt from "bcryptjs";
import { Op } from "sequelize";
import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleUserOrNull } from "../authorization/authorization.js";

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const users = {};

function trimmed(value) {
  return typeof value === "string" ? value.trim() : "";
}

function readUserId(value) {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return null;
  }

  const id = Number(value);

  if (!Number.isSafeInteger(id)) {
    return null;
  }

  return id;
}

function toProfile(user) {
  return {
    id: user.id,
    fName: user.fName,
    lName: user.lName,
    email: user.email,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function readProfile(body) {
  const password = typeof body?.password === "string" ? body.password : undefined;

  if (password !== undefined && password !== "" && password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  const fName = trimmed(body?.fName);
  const lName = trimmed(body?.lName);
  const email = trimmed(body?.email);
  const username = trimmed(body?.username).toLowerCase();

  if (!fName) {
    return { error: "First name is required." };
  }

  if (!lName) {
    return { error: "Last name is required." };
  }

  if (!email) {
    return { error: "Email is required." };
  }

  if (!EMAIL_REGEX.test(email)) {
    return { error: "Enter a valid email address." };
  }

  if (!username) {
    return { error: "Username is required." };
  }

  return {
    fName,
    lName,
    email,
    username,
    password: password ? password : null,
  };
}

users.findOne = async (req, res) => {
  const id = readUserId(req.params.id);

  if (id === null) {
    return res.status(400).send({ message: "User id must be a number." });
  }

  try {
    const user = await getAccessibleUserOrNull(req, id);

    if (!user) {
      return res.status(404).send({ message: `User with id=${id} not found.` });
    }

    return res.status(200).send(toProfile(user));
  } catch (error) {
    logger.error(`Failed to fetch profile: ${error.message}`);
    return res.status(500).send({ message: "Could not load the profile." });
  }
};

users.update = async (req, res) => {
  const id = readUserId(req.params.id);

  if (id === null) {
    return res.status(400).send({ message: "User id must be a number." });
  }

  const parsed = readProfile(req.body);

  if (parsed.error) {
    return res.status(400).send({ message: parsed.error });
  }

  try {
    const user = await getAccessibleUserOrNull(req, id);

    if (!user) {
      return res.status(404).send({ message: `User with id=${id} not found.` });
    }

    const usernameOwner = await db.user.findOne({
      where: { username: parsed.username, id: { [Op.ne]: user.id } },
    });

    if (usernameOwner) {
      return res.status(400).send({ message: "Username is already taken." });
    }

    const emailOwner = await db.user.findOne({
      where: { email: parsed.email, id: { [Op.ne]: user.id } },
    });

    if (emailOwner) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    const changes = {
      fName: parsed.fName,
      lName: parsed.lName,
      email: parsed.email,
      username: parsed.username,
    };

    if (parsed.password) {
      changes.password = await bcrypt.hash(parsed.password, SALT_ROUNDS);
    }

    await db.user.unscoped().update(changes, { where: { id: user.id } });
    await user.reload();
    return res.status(200).send(toProfile(user));
  } catch (error) {
    logger.error(`Failed to update profile: ${error.message}`);
    return res.status(500).send({ message: "Could not update the profile." });
  }
};

export default users;
