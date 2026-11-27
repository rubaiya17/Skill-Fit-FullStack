import "dotenv/config";
import express from "express";
import http from "http";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { Server } from "socket.io";
import { connectDB } from "./config/db.js";
import User from "./models/User.js";
import authRoutes from "./routes/auth.js";
import marketRoutes from "./routes/marketplace.js";
import skillExchangeRoutes from "./routes/skillExchange.js";
import quickJobRoutes from "./routes/quickJobs.js";
import safetyAdminRoutes from "./routes/safetyAdmin.js";
import { initSocket } from "./socket/index.js";
import { seedDefaultCategories } from "./utils/seedCategories.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
  },
});
initSocket(io);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "2mb" }));
app.use(morgan("dev"));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

app.get("/api/health", (req, res) =>
  res.json({ ok: true, service: "Skill-Fit API", database: "connected" }),
);
app.use("/api/auth", authRoutes);
app.use("/api/skill-exchange", skillExchangeRoutes);
app.use("/api/quick-jobs", quickJobRoutes);
app.use("/api", safetyAdminRoutes);
app.use("/api", marketRoutes);

app.use((req, res) => res.status(404).json({ message: "Endpoint not found." }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Unexpected server error." });
});

const port = process.env.PORT || 5000;
connectDB()
  .then(async () => {
    await User.syncIndexes();
    await seedDefaultCategories();
    server.listen(port, () =>
      console.log(`Skill-Fit API listening on http://localhost:${port}`),
    );
  })
  .catch((err) => {
    console.error("Database connection failed:", err.message);
    process.exit(1);
  });
