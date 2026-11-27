import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import * as konoranoController from "../controllers/konoranoController.js";
import { validateKonorano, validateObjectId, validatePagination } from "../middleware/validation.js";
import { bookUpload, discardUploadsOnError } from "../utils/uploads.js";

const router = express.Router();
// discardUploadsOnError goes first so it also covers files multer saved before a later step failed.
const upload = [adminAuth, discardUploadsOnError, bookUpload("konorano")];

router.get("/", validatePagination, konoranoController.getAllKonoranos);
router.get("/:id", validateObjectId, konoranoController.getKonoranoById);
router.post("/", ...upload, ...validateKonorano, konoranoController.createKonorano);
router.put("/:id", ...validateObjectId, ...upload, ...validateKonorano, konoranoController.updateKonorano);
router.delete("/:id", adminAuth, ...validateObjectId, konoranoController.deleteKonorano);

export default router;
