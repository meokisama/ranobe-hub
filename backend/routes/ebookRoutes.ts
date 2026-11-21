import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import * as ebookController from "../controllers/ebookController.js";
import { uploadLimiter } from "../middleware/security.js";
import { createUploadMiddleware, ebookUploadConfig } from "../utils/multerConfig.js";
import { validateEbook, validateObjectId, validatePagination } from "../middleware/validation.js";

const router = express.Router();

const uploadFields = createUploadMiddleware(ebookUploadConfig);

router.get("/", validatePagination, ebookController.getAllEbooks);

router.get("/:id", validateObjectId, ebookController.getEbookById);

router.post("/", [adminAuth, uploadLimiter, uploadFields, ...validateEbook], ebookController.createEbook);

router.put("/:id", [adminAuth, uploadLimiter, ...validateObjectId, uploadFields, ...validateEbook], ebookController.updateEbook);

router.delete("/:id", [adminAuth, ...validateObjectId], ebookController.deleteEbook);

export default router;
