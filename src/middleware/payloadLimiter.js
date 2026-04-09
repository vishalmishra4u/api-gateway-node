import express from "express";

// Different limits for different content types
export const jsonPayloadLimiter = express.json({
  limit: "10kb", // 10kb for regular JSON API requests
});

export const formPayloadLimiter = express.urlencoded({
  limit: "10kb",
  extended: true,
});

// For file upload routes — you'd increase this selectively
export const uploadPayloadLimiter = express.json({
  limit: "5mb",
});

// Middleware that catches payload size errors from express
// (express throws a 413 internally, this formats it nicely)
export function payloadErrorHandler(err, req, res, next) {
  if (err.type === "entity.too.large") {
    return res.status(413).json({
      status: "error",
      message: `Payload too large. Maximum size allowed is ${err.limit}`,
    });
  }
  next(err);
}
