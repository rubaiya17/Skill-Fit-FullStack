import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function protect(req, res, next) {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token)
      return res.status(401).json({ message: "Please sign in first." });

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id).select("-passwordHash");
    if (!user) return res.status(401).json({ message: "Account not found." });
    if (user.accountStatus === "suspended") {
      return res
        .status(403)
        .json({
          message: "Your account is suspended. Please contact support.",
        });
    }

    req.user = user;
    next();
  } catch {
    return res
      .status(401)
      .json({ message: "Session expired. Please sign in again." });
  }
}

export async function optionalProtect(req, res, next) {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (token) {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.id).select("-passwordHash");
      if (user && user.accountStatus !== "suspended") req.user = user;
    }
  } catch {
    // Treat expired/invalid tokens on public endpoints as guest
  }
  next();
}

export const only =
  (...roles) =>
  (req, res, next) => {
    if (roles.includes(req.user.role)) return next();
    if (
      roles.includes("individual") &&
      ["customer", "provider"].includes(req.user.role)
    )
      return next();
    return res
      .status(403)
      .json({ message: "You do not have permission for this action." });
  };
