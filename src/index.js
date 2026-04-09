import express from "express";
import config from "./config/index.js";
import { resolveRoute } from "./proxy/router.js";
import { authenticate } from "./middleware/auth.js";
import { globalLimiter, authLimiter } from "./middleware/rateLimiter.js";
import {
  jsonPayloadLimiter,
  formPayloadLimiter,
  payloadErrorHandler,
} from "./middleware/payloadLimiter.js";

import { requestId, requestLogger } from "./middleware/logger.js"; //

const app = express();

// 1. Request ID — must be first so every log has an ID
app.use(requestId);

// 2. Logger — right after ID so it logs everything below
app.use(requestLogger);

// 3. Payload limiting — first line of defense
app.use(jsonPayloadLimiter);
app.use(formPayloadLimiter);

// 4. Rate limiting — before auth so abusers burn requests on 429 not 401 ──
app.use(globalLimiter);
app.use("/api/users/login", authLimiter);
app.use("/api/users/register", authLimiter);

// 5. Auth
app.use(authenticate);

// 6. Health check — important for load balancers & uptime monitoring
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// All API traffic goes through the router
app.use("/api", resolveRoute);

// 7. Error handlers
app.use(payloadErrorHandler);

// Global error handler — catches anything that slips through
app.use((err, req, res, next) => {
  console.error(`[${req.id}] Gateway Error:`, err); // log with request ID
  res.status(500).json({ status: "error", message: "Internal gateway error" });
});

app.listen(config.port, () => {
  console.log(`API Gateway running on port ${config.port}`);
});
