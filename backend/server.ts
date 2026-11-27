import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import compression from "compression";
import config from "./config/config.js";
import { connectDB } from "./config/db.js";
import ebookRoutes from "./routes/ebookRoutes.js";
import konoranoRoutes from "./routes/konoranoRoutes.js";
import hakoRoutes from "./routes/hakoRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import publisherRoutes from "./routes/publisherRoutes.js";
import subscriberRoutes from "./routes/subscriberRoutes.js";
import readerRoutes from "./routes/readerRoutes.js";
import adminAuth from "./middleware/adminAuth.js";
import { apiLimiter } from "./middleware/security.js";
import { errorHandler, notFoundRoute } from "./middleware/errorHandler.js";
import { COVERS_DIR, ensureUploadDirs, receiveBookPart } from "./utils/uploads.js";
import { HttpError } from "./utils/httpError.js";

const app = express();
app.disable("x-powered-by");

app.use(
  cors({
    // No Origin header: server-to-server calls and curl.
    origin: (origin, callback) => {
      if (!origin || config.corsOrigins.includes(origin)) callback(null, true);
      else callback(new HttpError(403, "Origin không được phép"));
    },
  }),
);
// Covers arrive as multipart and books as raw parts; JSON bodies are a few fields.
app.use(express.json({ limit: "100kb" }));
app.use(compression());

for (const prefix of ["/api/ebooks", "/api/konoranos", "/api/hakos", "/api/publishers", "/api/subscribers"]) app.use(prefix, apiLimiter);

app.use("/api/ebooks", ebookRoutes);
app.use("/api/konoranos", konoranoRoutes);
app.use("/api/hakos", hakoRoutes);
app.use("/api/admin", adminRoutes);
app.put("/api/uploads/:id", adminAuth, receiveBookPart);
app.use("/api/publishers", publisherRoutes);
app.use("/api/subscribers", subscriberRoutes);
app.use("/uploads/covers", express.static(COVERS_DIR, { maxAge: "30d", immutable: true }));
app.use(readerRoutes);

app.use("/api", notFoundRoute);
app.use(errorHandler);

async function start(): Promise<void> {
  await ensureUploadDirs();
  await connectDB();
  const server = app.listen(config.port, () => console.log(`Server chạy tại http://localhost:${config.port} (${process.env.NODE_ENV ?? "development"})`));

  const shutdown = (signal: string) => {
    console.log(`${signal}: đang dừng server...`);
    server.close(() => {
      void mongoose.disconnect().finally(() => process.exit(0));
    });
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start().catch((err: unknown) => {
  console.error("Không khởi động được server:", err);
  process.exit(1);
});
