const bcrypt = require("bcrypt");
const env = require("../config/env");
const userRepository = require("../repositories/userRepository");
const { signToken } = require("../utils/jwt");
const { AppError } = require("../utils/errors");

async function register({ name, email, password, role = "PATIENT" }) {
  const existingUser = await userRepository.findByEmail(email);
  if (existingUser) {
    throw new AppError(409, "An account with this email already exists.", [
      { field: "email", message: "An account with this email already exists." },
    ]);
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

  let user;
  try {
    user = await userRepository.createUser({
      name,
      email,
      passwordHash,
      role,
    });
  } catch (error) {
    if (error.code === "23505") {
      throw new AppError(409, "An account with this email already exists.", [
        { field: "email", message: "An account with this email already exists." },
      ]);
    }
    throw error;
  }

  const token = signToken({ id: user.id, role: user.role });
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token,
  };
}

async function login({ email, password }) {
  const user = await userRepository.findByEmail(email);
  if (!user) {
    throw new AppError(401, "Invalid email or password.");
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    throw new AppError(401, "Invalid email or password.");
  }

  const token = signToken({ id: user.id, role: user.role });
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token,
  };
}

async function getCurrentUser(userId) {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new AppError(401, "Invalid or expired session. Please log in again.");
  }
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

module.exports = {
  register,
  login,
  getCurrentUser,
};
