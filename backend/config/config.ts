import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`Thiếu biến môi trường bắt buộc: ${name}. Kiểm tra file .env.`);
    process.exit(1);
  }
  return value;
}

const jwtSecret = required("JWT_SECRET");
if (jwtSecret.length < 32) console.warn("JWT_SECRET nên dài ít nhất 32 ký tự.");

const frontendUrl = (process.env.FRONTEND_URL ?? "http://localhost:3002").replace(/\/$/, "");

const config = {
  port: Number(process.env.PORT) || 3001,

  jwtSecret,
  jwtExpiresIn: "24h",
  adminPasswordHash: required("ADMIN_PASSWORD"),

  frontendUrl,
  // The backend's own origin is listed for the web reader it serves at /reader.
  corsOrigins: [...new Set([frontendUrl, "https://hub.ranobe.vn", "https://hub.lightnovel.vn", "http://localhost:3002"])],
  revalidateSecret: process.env.REVALIDATE_SECRET,

  mongo: {
    uri: process.env.MONGO_URI ?? "mongodb://localhost:27017/reader",
    user: process.env.MONGO_USER,
    password: process.env.MONGO_PASSWORD,
    authSource: process.env.MONGO_AUTH_SOURCE ?? "admin",
    ssl: process.env.MONGO_SSL === "true",
  },

  email: {
    resendApiKey: process.env.RESEND_API_KEY,
    from: process.env.EMAIL_FROM ?? "Ranobe Hub <noreply@ranobe.vn>",
    admin: process.env.ADMIN_EMAIL,
  },
} as const;

export default config;
