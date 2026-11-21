import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import * as hakoController from "../controllers/hakoController.js";
import { validateHako, validateObjectId, validatePagination } from "../middleware/validation.js";

const router = express.Router();

router.get("/", validatePagination, hakoController.getAllHakos);

router.get("/by-hako-id/:hakoId", hakoController.getHakoByHakoId);

router.get("/:id", validateObjectId, hakoController.getHakoById);

router.post("/", [adminAuth, ...validateHako], hakoController.createHako);

router.put("/:id", [adminAuth, ...validateObjectId, ...validateHako], hakoController.updateHako);

router.delete("/:id", [adminAuth, ...validateObjectId], hakoController.deleteHako);

export default router;
