import express from "express";
import "dotenv/config";
import cookieParser from "cookie-parser";
import cors from "cors";
import { connectDb } from "./config/db.js";
import { isProduction } from "./config/token.js";
import { authRouter } from "./routes/auth.route.js";
import userRoute from "./routes/user.route.js";
import listingRoute from "./routes/listing.route.js";
import bookingRoute from "./routes/booking.route.js";

// dotenv.config();

// Zaroori env variables check
const requiredEnv = ["MONGO_URI", "JWT_SECRET"];
const missing = requiredEnv.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing env variables: ${missing.join(", ")}`);
  process.exit(1);
}

const app = express();

// Render/Railway jaise proxy ke peeche secure cookies ke liye
if (isProduction()) {
  app.set("trust proxy", 1);
}

app.use(express.json());
app.use(cookieParser());

// CORS: sirf allowed origins (credentials ke saath "sab allow" karna unsafe hai)
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Postman / server-to-server requests ka origin nahi hota
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

const port = process.env.PORT || 8000;

// Routes
app.use("/api/auth", authRouter);
app.use("/api/user", userRoute);
app.use("/api/listing", listingRoute);
app.use("/api/booking", bookingRoute);

// Health check route
app.get("/", (req, res) => {
  res.json({ message: "Airbnb Clone API is running!" });
});
// Render Health Check
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Airbnb backend is running",
    timestamp: new Date().toISOString(),
  });
});
// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Global error handler (multer, CORS etc. ke errors yahan aate hain)
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.name === "MulterError" ? 400 : err.status || 500;
  res.status(status).json({ message: err.message || "Internal server error" });
});

// Pehle DB connect, phir server start
const start = async () => {
  await connectDb();
  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
};

start();
