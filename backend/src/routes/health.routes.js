
import { Router } from "express";
import pool from "../config/database.js";

const router = Router();

router.get("/health", async (req, res) => {

    res.set("Cache-Control", "no-store");

    try {
        await pool.query({
            text: "SELECT 1",
            query_timeout: 3000
        });

        res.status(200).json({
            status: "healthy",
            service: "shopnest-backend",
            database: "connected",
            version: process.env.APP_VERSION || "development",
            uptime: Math.floor(process.uptime()),
            timestamp: new Date().toISOString()
        });

    } catch {

        res.status(503).json({
            status: "unhealthy",
            service: "shopnest-backend",
            database: "disconnected",
            version: process.env.APP_VERSION || "development",
            timestamp: new Date().toISOString()
        });
    }
});

router.get("/version", (req, res) => {

    res.set("Cache-Control", "no-store");

    res.status(200).json({
        application: "ShopNest",
        service: "backend",
        version: process.env.APP_VERSION || "development",
        environment: process.env.NODE_ENV || "development"
    });
});

export default router;
