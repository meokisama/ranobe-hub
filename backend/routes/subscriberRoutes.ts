import express from "express";
import * as subscriberController from "../controllers/subscriberController.js";
import { validateSubscriber, validateUnsubscribeToken } from "../middleware/validation.js";

const router = express.Router();

router.post("/subscribe", validateSubscriber, subscriberController.subscribe);

router.get("/unsubscribe", validateUnsubscribeToken, subscriberController.unsubscribe);

export default router;
