import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import * as ebookController from "../controllers/ebookController.js";
import { validateEbook, validateObjectId, validatePagination } from "../middleware/validation.js";
import { bookUpload, discardUploadsOnError } from "../utils/uploads.js";

const router = express.Router();
// discardUploadsOnError goes first so it also covers files multer saved before a later step failed.
const upload = [adminAuth, discardUploadsOnError, bookUpload("ebook")];

router.get("/", validatePagination, ebookController.getAllEbooks);
router.get("/:id", validateObjectId, ebookController.getEbookById);
router.post("/", ...upload, ...validateEbook, ebookController.createEbook);
router.put("/:id", ...validateObjectId, ...upload, ...validateEbook, ebookController.updateEbook);
router.delete("/:id", adminAuth, ...validateObjectId, ebookController.deleteEbook);

export default router;
