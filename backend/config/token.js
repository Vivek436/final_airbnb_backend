import jwt from "jsonwebtoken";

const genToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const isProduction = () => process.env.NODE_ENVIRONMENT === "production";

// Production me frontend (Vercel) aur backend alag domain par hote hain,
// isliye cross-site cookie ke liye sameSite "none" + secure chahiye.
const cookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: isProduction() ? "none" : "lax",
});

export { genToken, cookieOptions, isProduction };
