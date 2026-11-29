const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "";
if (JWT_SECRET.length < 32 || /change-this|replace-me|your-secret/i.test(JWT_SECRET)) {
  throw new Error("Set JWT_SECRET to a random value of at least 32 characters");
}

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "24h", algorithm: "HS256" });
}

// Optional auth: attaches req.user if a valid token is present, but does not
// block anonymous demo usage (dashboard/chat can run without login).
function optionalAuth(req, res, next) {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    try {
      req.user = jwt.verify(header.split(" ")[1], JWT_SECRET, { algorithms: ["HS256"] });
    } catch (e) {
      // invalid token -> proceed as anonymous
    }
  }
  next();
}

// Strict auth: required for admin routes (dashboard analytics, ban management)
function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing authorization token" });
  }
  try {
    req.user = jwt.verify(header.split(" ")[1], JWT_SECRET, { algorithms: ["HS256"] });
    next();
  } catch (e) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

module.exports = { signToken, optionalAuth, requireAuth, JWT_SECRET };
