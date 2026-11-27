import express from "express";
import * as adminController from "../controllers/adminController.js";
import adminAuth from "../middleware/adminAuth.js";
import { loginLimiter } from "../middleware/security.js";
import { validateLogin } from "../middleware/validation.js";

const router = express.Router();

router.post("/login", loginLimiter, validateLogin, adminController.login);
router.get("/verify", adminAuth, adminController.verify);

export default router;
