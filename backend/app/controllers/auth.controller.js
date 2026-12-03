import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import db from "../models/index.js";
import authConfig from "../config/auth.config.js";
import logger from "../config/logger.js";

const SALT_ROUNDS = 10;
const SESSION_SECONDS = 86400;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const auth = {};

function trimmed(value) {
  return typeof value === "string" ? value.trim() : "";
}

function toPayload(user, token) {
  return {
    userId: user.id,
    username: user.username,
    email: user.email,
    fName: user.fName,
    lName: user.lName,
    role: user.role,
    token,
  };
}

function registerMessage(body) {
  const fName = trimmed(body?.fName);
  const lName = trimmed(body?.lName);
  const email = trimmed(body?.email);
  const username = trimmed(body?.username);
  const password = typeof body?.password === "string" ? body.password : "";

  if (!fName) {
    return "First name is required.";
  }

  if (!lName) {
    return "Last name is required.";
  }

  if (!email) {
    return "Email is required.";
  }

  if (!EMAIL_REGEX.test(email)) {
    return "Enter a valid email address.";
  }

  if (!username) {
    return "Username is required.";
  }

  if (!password) {
    return "Password is required.";
  }

  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }

  return null;
}

async function issueSession(user) {
  const existing = await db.session.findOne({
    where: {
      email: user.email,
      token: { [Op.ne]: "" },
      expirationDate: { [Op.gt]: new Date() },
    },
  });

  if (existing) {
    return existing.token;
  }

  const token = jwt.sign({ id: user.id }, authConfig.secret, { expiresIn: SESSION_SECONDS });
  const expirationDate = new Date(Date.now() + SESSION_SECONDS * 1000);

  await db.session.create({
    token,
    email: user.email,
    expirationDate,
    userId: user.id,
  });

  return token;
}

auth.register = async (req, res) => {
  const message = registerMessage(req.body);

  if (message) {
    return res.status(400).send({ message });
  }

  const email = trimmed(req.body.email);
  const username = trimmed(req.body.username).toLowerCase();

  try {
    const usernameTaken = await db.user.findOne({ where: { username } });

    if (usernameTaken) {
      return res.status(400).send({ message: "Username is already taken." });
    }

    const emailTaken = await db.user.findOne({ where: { email } });

    if (emailTaken) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    const password = await bcrypt.hash(req.body.password, SALT_ROUNDS);
    const user = await db.user.create({
      fName: trimmed(req.body.fName),
      lName: trimmed(req.body.lName),
      email,
      username,
      password,
      role: "worker",
    });
    const token = await issueSession(user);

    return res.status(201).send(toPayload(user, token));
  } catch (error) {
    logger.error(`Registration failed: ${error.message}`);
    return res.status(500).send({ message: "Unable to register." });
  }
};

auth.login = async (req, res) => {
  const username = trimmed(req.body?.username).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!username) {
    return res.status(400).send({ message: "Username is required." });
  }

  if (!password) {
    return res.status(400).send({ message: "Password is required." });
  }

  try {
    const user = await db.user.unscoped().findOne({ where: { username } });
    const matches = user ? await bcrypt.compare(password, user.password) : false;

    if (!user || !matches) {
      return res.status(401).send({ message: "Invalid username or password." });
    }

    const token = await issueSession(user);
    return res.status(200).send(toPayload(user, token));
  } catch (error) {
    logger.error(`Login failed: ${error.message}`);
    return res.status(500).send({ message: "Unable to sign in." });
  }
};

auth.logout = async (req, res) => {
  try {
    await req.authSession.update({ token: "" });
    return res.status(200).send({ message: "Signed out." });
  } catch (error) {
    logger.error(`Logout failed: ${error.message}`);
    return res.status(500).send({ message: "Unable to sign out." });
  }
};

export default auth;
