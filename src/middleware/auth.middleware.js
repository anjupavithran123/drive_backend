import jwt from "jsonwebtoken";

export const protect = (req, res, next) => {
  const auth = req.headers.authorization;

  if (!auth?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token" });
  }

  const token = auth.split(" ")[1];

  try {
    const decoded = jwt.decode(token); // 👈 decode ONLY

    if (!decoded?.sub) {
      return res.status(401).json({ message: "Invalid token payload" });
    }

    req.user = {
      id: decoded.sub,      // Supabase user id
      email: decoded.email,
    };

    next();
  } catch (err) {
    console.error("AUTH ERROR:", err);
    res.status(401).json({ message: "Auth failed" });
  }
};
