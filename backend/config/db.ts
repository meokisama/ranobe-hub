import mongoose from "mongoose";
import config from "./config.js";

export async function connectDB(): Promise<void> {
  const { uri, user, password, authSource, ssl } = config.mongo;

  mongoose.connection.on("error", (err) => console.error("MongoDB error:", err));
  mongoose.connection.on("disconnected", () => console.warn("MongoDB mất kết nối, đang thử lại..."));

  await mongoose.connect(uri, {
    // Passed as options rather than spliced into the URI, so special characters in the password are safe.
    ...(user && password ? { auth: { username: user, password }, authSource } : {}),
    ssl,
    retryWrites: true,
    w: "majority",
    maxPoolSize: 10,
    connectTimeoutMS: 30000,
    socketTimeoutMS: 45000,
  });
  console.log("MongoDB đã kết nối");
}
