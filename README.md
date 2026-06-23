# api-gateway-node

> A production-ready API Gateway built with Node.js — authentication, rate limiting, payload limiting, and request logging out of the box.

---

## What is an API Gateway?

Think of an API Gateway like the front desk of a large office building. Every visitor (request) has to pass through it before reaching any internal department (microservice). The front desk:

- **Checks your ID** — Are you who you say you are? *(Authentication)*
- **Limits how often you can buzz in** — You can't walk in 1000 times a minute. *(Rate Limiting)*
- **Checks the size of your package** — No one gets in carrying a 10 kg box. *(Payload Limiting)*
- **Keeps a visitor log** — Every entry and exit is recorded. *(Logging)*

This library gives you that smart front desk, ready to sit in front of any Node.js/Express-based backend.

---

## Features

- **JWT Authentication** — Validates bearer tokens on every incoming request
- **Rate Limiting** — Backed by Redis; limits requests per client over a sliding window
- **Payload Limiting** — Rejects requests whose body exceeds a configurable size threshold
- **HTTP Proxy** — Forwards validated requests to your upstream services via `http-proxy-middleware`
- **Request Logging** — Structured HTTP logs using `morgan`
- **Docker-first** — Ships with a `Dockerfile` and `docker-compose.yml` for zero-friction setup
- **Hot reload in dev** — Powered by `nodemon`

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- [Docker](https://www.docker.com/) & Docker Compose (recommended)
- A running Redis instance (handled automatically via Docker Compose)

---

## Getting Started

### Option A — Docker Compose (Recommended)

The fastest path. Docker Compose spins up both the gateway and Redis together.

```bash
git clone https://github.com/vishalmishra4u/api-gateway-node.git
cd api-gateway-node
docker compose up --build
```

The gateway will be available at `http://localhost:3000`.

### Option B — Local (Manual)

If you prefer running without Docker:

```bash
git clone https://github.com/vishalmishra4u/api-gateway-node.git
cd api-gateway-node
npm install
```

Make sure you have a Redis server running locally, then:

```bash
npm run dev      # development mode with hot reload
# or
npm start        # production mode
```

---

## Configuration

All configuration is driven by environment variables. Copy or edit the `.env` file:

```env
PORT=3000
JWT_SECRET=your_jwt_secret_here
REDIS_HOST=redis        # use 'localhost' if running without Docker
REDIS_PORT=6379
```

> ⚠️ **Security note:** The `.env` file in this repo is for development only. Never commit real secrets to version control in production. Use a secrets manager (e.g. AWS Secrets Manager, HashiCorp Vault) instead.

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Port the gateway listens on |
| `JWT_SECRET` | — | Secret used to verify JWT tokens |
| `REDIS_HOST` | `redis` | Hostname of your Redis server |
| `REDIS_PORT` | `6379` | Port of your Redis server |

---

## Usage

### Authenticating Requests

Every request must include a valid JWT in the `Authorization` header:

```http
GET /your-upstream-route HTTP/1.1
Host: localhost:3000
Authorization: Bearer <your_jwt_token>
```

Requests without a valid token will receive a `401 Unauthorized` response.

### Rate Limiting

Requests are counted per client (typically by IP) using Redis as the store. If a client exceeds the configured limit within the time window, they'll receive a `429 Too Many Requests` response.

Think of it like a tollbooth with a car counter — after a set number of cars per hour, the lane closes temporarily.

### Payload Limiting

Request bodies above the configured size limit are rejected before they reach your upstream service. This protects your backend from accidentally processing or storing unexpectedly large payloads — like a bouncer at the door who won't let anyone in carrying oversized bags.

### Proxying to Upstream Services

Once a request passes all middleware checks, it's forwarded to your configured upstream service using `http-proxy-middleware`. Configure your target service URL in the gateway's routing config.

---

## Project Structure

```
api-gateway-node/
├── src/
│   └── index.js          # Main entry point; wires together all middleware
├── .env                  # Environment variables (dev only)
├── Dockerfile            # Container image for the gateway
├── docker-compose.yml    # Orchestrates gateway + Redis
├── package.json
└── README.md
```

---

## API Reference

The gateway itself doesn't expose application-level routes — it acts as a transparent proxy. All routes are passed through to your upstream service after middleware validation.

### Middleware Pipeline

Every request passes through this chain in order:

```
Incoming Request
      │
      ▼
  [morgan]          → Logs the request
      │
      ▼
  [authMiddleware]  → Validates JWT (returns 401 if invalid)
      │
      ▼
  [rateLimiter]     → Checks rate limit via Redis (returns 429 if exceeded)
      │
      ▼
  [payloadLimiter]  → Checks body size (returns 413 if too large)
      │
      ▼
  [proxy]           → Forwards to upstream service
```

### Response Codes

| Code | Meaning |
|------|---------|
| `200` | Request forwarded successfully |
| `401` | Missing or invalid JWT |
| `413` | Request payload too large |
| `429` | Rate limit exceeded |
| `502` | Upstream service unavailable |

---

## Examples

### Generating a Test JWT

You can generate a token for local testing using Node.js:

```js
import jwt from 'jsonwebtoken';

const token = jwt.sign({ userId: '123', role: 'admin' }, 'your_jwt_secret_here', {
  expiresIn: '1h',
});

console.log(token);
```

### Making an Authenticated Request with curl

```bash
curl -X GET http://localhost:3000/api/resource \
  -H "Authorization: Bearer <your_token>"
```

### Triggering a Rate Limit Error (for testing)

```bash
# Run this in a loop to exceed the rate limit
for i in {1..200}; do
  curl -s -o /dev/null -w "%{http_code}\n" \
    -H "Authorization: Bearer <token>" \
    http://localhost:3000/api/resource
done
```

---

## Docker Details

The `docker-compose.yml` sets up two services:

- **`redis`** — Official Redis 7 Alpine image with a health check. The gateway won't start until Redis is confirmed healthy.
- **`gateway`** — Built from the local `Dockerfile`. Your source code is volume-mounted for hot reload during development.

To stop everything:

```bash
docker compose down
```

To stop and also remove the Redis data volume:

```bash
docker compose down -v
```

---

## Contributing

Contributions are welcome! Here's how to get started:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'Add my feature'`
4. Push to your branch: `git push origin feature/my-feature`
5. Open a Pull Request

Please keep PRs focused — one feature or fix per PR makes review much easier.

### Running Tests

```bash
npm test
```

> Note: Tests are not yet implemented. Contributions adding a test suite (e.g. with Jest or Vitest) are especially welcome!

---

## FAQ

**Q: Can I use this in production?**  
A: The core functionality is production-capable, but you should audit the JWT secret handling, configure proper rate limit thresholds for your traffic, and replace the `.env` file with a proper secrets management solution before going live.

**Q: What Redis version is required?**  
A: Redis 7 or higher is recommended. The `docker-compose.yml` uses `redis:7-alpine` by default.

**Q: Can I run this without Redis?**  
A: Not currently — the rate limiter depends on Redis as its store. If you don't need rate limiting, you could swap `rate-limit-redis` for an in-memory store like the default `express-rate-limit` memory store, but this won't work across multiple gateway instances.

**Q: How do I point the gateway at my upstream service?**  
A: Configure the proxy target in `src/index.js` where `http-proxy-middleware` is set up. Look for the `createProxyMiddleware` call and update the `target` URL to your service.

**Q: Does this support multiple upstream targets / routing rules?**  
A: Not out of the box yet — it proxies to a single upstream. Adding path-based routing is a natural next step and a great area for contributions.

---

## License

ISC © [vishalmishra4u](https://github.com/vishalmishra4u)
