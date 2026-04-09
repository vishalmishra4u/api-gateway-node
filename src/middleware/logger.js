import morgan from "morgan";
import { v4 as uuidv4 } from "uuid";

// Step 1 — Attach a unique ID to every incoming request
// This runs before morgan so the ID is available in the log format
export function requestId(req, res, next) {
  const id = uuidv4(); // e.g. "a3f9bc12-4d1e-..."
  req.id = id; // available to all downstream middleware
  res.setHeader("X-Request-ID", id); // send it back to the client too
  next();
}

// Step 2 — Custom morgan token for request ID
// morgan doesn't know about req.id by default — we teach it
morgan.token("id", (req) => req.id);

// Step 3 — Custom token for authenticated user
morgan.token("user", (req) => {
  return req.user ? `user:${req.user.id}` : "unauthenticated";
});

// Step 4 — Log format
// :id          → our custom request ID
// :method      → GET, POST etc
// :url         → /api/users/profile
// :status      → 200, 401, 429 etc
// :response-time → ms taken
// :user        → our custom user token
const LOG_FORMAT = "[:id] :method :url | :status | :response-time ms | :user";

// Step 5 — Build the logger middleware
// 'dev' is a preset, but we override it with our custom format
export const requestLogger = morgan(LOG_FORMAT, {
  // Skip logging health checks — they'd spam your logs every few seconds
  skip: (req) => req.path === "/health",

  // stream lets you pipe logs anywhere — stdout, a file, or a log service
  stream: {
    write: (message) => {
      // Strip trailing newline morgan adds
      console.log(message.trim());
    },
  },
});
