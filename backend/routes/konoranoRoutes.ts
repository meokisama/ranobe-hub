import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import * as konoranoController from "../controllers/konoranoController.js";
import { createUploadMiddleware, konoranoUploadConfig } from "../utils/multerConfig.js";
import { validateKonorano, validateObjectId, validatePagination } from "../middleware/validation.js";

const router = express.Router();

const uploadFields = createUploadMiddleware(konoranoUploadConfig);

router.get("/", validatePagination, konoranoController.getAllKonoranos);

router.get("/:id", validateObjectId, konoranoController.getKonoranoById);

router.post("/", [adminAuth, uploadFields, ...validateKonorano], konoranoController.createKonorano);

router.put("/:id", [adminAuth, ...validateObjectId, uploadFields, ...validateKonorano], konoranoController.updateKonorano);

router.delete("/:id", [adminAuth, ...validateObjectId], konoranoController.deleteKonorano);

export default router;
