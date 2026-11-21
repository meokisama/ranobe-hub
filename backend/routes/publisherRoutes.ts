import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import * as publisherController from "../controllers/publisherController.js";
import { validatePublisher, validateObjectId } from "../middleware/validation.js";

const router = express.Router();

router.get("/", publisherController.getAllPublishers);

router.post("/", [adminAuth, ...validatePublisher], publisherController.createPublisher);

router.put("/:id", [adminAuth, ...validateObjectId, ...validatePublisher], publisherController.updatePublisher);

router.delete("/:id", [adminAuth, ...validateObjectId], publisherController.deletePublisher);

export default router;
