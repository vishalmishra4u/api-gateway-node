import dotenv from "dotenv";
dotenv.config();

export default {
  port: process.env.PORT || 3000,
  jwt: {
    secret: process.env.JWT_SECRET,
  },
  redis: {
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: process.env.REDIS_PORT || 6379,
  },
  services: {
    // TODO: Change according to microservices
    "/api/users": {
      targets: [
        "http://localhost:4001",
        "http://localhost:4002", // second instance for LB
      ],
    },
    "/api/orders": {
      targets: ["http://localhost:5001"],
    },
  },
};
