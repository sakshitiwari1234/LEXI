const jwt = require("jsonwebtoken");

module.exports = function auth(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Missing authorization token" });
  }

  const token = header.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // ✅ decoded should contain { id, email }
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid/Expired token" });
  }
};
