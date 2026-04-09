import jwt from "jsonwebtoken";
import config from "../config/index.js";

// Routes that don't need a token (login, register, public endpoints)
//TODO: Change the routes
const PUBLIC_ROUTES = [
  { path: "/api/users/login", method: "POST" },
  { path: "/api/users/register", method: "POST" },
  { path: "/health", method: "GET" },
];

function isPublicRoute(req) {
  return PUBLIC_ROUTES.some(
    (route) => req.path === route.path && req.method === route.method
  );
}

export function authenticate(req, res, next) {
  // Skip auth for public routes
  if (isPublicRoute(req)) return next();

  const authHeader = req.headers["authorization"];

  // Header must look like: "Bearer <token>"
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      status: "error",
      message: "Missing or malformed Authorization header",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    // jwt.verify throws if token is invalid or expired
    const decoded = jwt.verify(token, config.jwt.secret);

    // Attach decoded payload to request — proxy will forward this downstream
    req.user = decoded;
    next();
  } catch (err) {
    // Distinguish between expiry and actual invalidity — useful for clients
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({
        status: "error",
        message: "Token expired",
      });
    }

    return res.status(401).json({
      status: "error",
      message: "Invalid token",
    });
  }
}
