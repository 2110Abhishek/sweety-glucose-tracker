const env = require("../config/env");
const authService = require("../services/authService");
const asyncHandler = require("../utils/asyncHandler");
const { getAuthCookieOptions } = require("../utils/jwt");
const { sendSuccess } = require("../utils/response");

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  const { user, token } = await authService.register({
    name,
    email,
    password,
    role,
  });

  res.cookie(env.cookieName, token, getAuthCookieOptions());
  return sendSuccess(res, {
    statusCode: 201,
    message: "Account registered successfully.",
    data: user,
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { user, token } = await authService.login({ email, password });

  res.cookie(env.cookieName, token, getAuthCookieOptions());
  return sendSuccess(res, {
    statusCode: 200,
    message: "Logged in successfully.",
    data: user,
  });
});

const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "lax",
    path: "/",
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: "Logged out successfully.",
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    data: user,
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
};

