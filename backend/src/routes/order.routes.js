
import { Router } from "express";

import {
    placeOrder,
    getOrder
} from "../controllers/order.controller.js";

const router = Router();

router.post("/", placeOrder);
router.get("/:id", getOrder);

export default router;
