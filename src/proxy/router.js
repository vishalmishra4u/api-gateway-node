import { createProxyMiddleware } from "http-proxy-middleware";
import config from "../config/index.js";
import { getNextTarget } from "./loadBalancer.js";

const routes = {};

// Pre-build proxy middleware for each service at startup
// (more efficient than creating them per-request)
for (const [pathPrefix, serviceConfig] of Object.entries(config.services)) {
  routes[pathPrefix] = createProxyMiddleware({
    router: (req) => {
      // This is called per-request — load balancer picks the target
      const target = getNextTarget(pathPrefix);
      console.log(`[Router] ${req.method} ${req.path} → ${target}`);
      return target;
    },
    changeOrigin: true, // rewrites the Host header to match target
    on: {
      error: (err, req, res) => {
        console.error(`[Router] Proxy error for ${req.path}:`, err.message);
        res.status(502).json({
          status: "error",
          message: "Bad Gateway — upstream service unavailable",
        });
      },
      proxyReq: (proxyReq, req) => {
        // Forward the request ID downstream so services can trace it
        if (req.id) proxyReq.setHeader("X-Request-ID", req.id);
        if (req.user) {
          // Pass decoded JWT payload downstream as a header
          // so services don't need to re-verify the token
          proxyReq.setHeader("X-User", JSON.stringify(req.user));
        }
      },
    },
  });
}

// Matches incoming request path to the correct proxy
export function resolveRoute(req, res, next) {
  const matchedPrefix = Object.keys(routes).find((prefix) =>
    req.path.startsWith(prefix)
  );

  if (!matchedPrefix) {
    return res.status(404).json({
      status: "error",
      message: `No service registered for path: ${req.path}`,
    });
  }

  return routes[matchedPrefix](req, res, next);
}
