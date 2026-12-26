
import express from "express";
import cors from "cors";
import helmet from "helmet";

import productRoutes from "./routes/product.routes.js";
import orderRoutes from "./routes/order.routes.js";
import healthRoutes from "./routes/health.routes.js";

import {
    notFoundHandler,
    errorHandler
} from "./middleware/errorHandler.js";

const app = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(cors({
    origin: process.env.CORS_ORIGIN ||
        "http://localhost:5173"
}));

app.use(express.json({
    limit: "100kb"
}));

app.get("/", (req, res) => {

    res.status(200).json({
        application: "ShopNest API",
        message: "ShopNest backend is running",
        version: process.env.APP_VERSION || "development"
    });
});

app.use("/api", healthRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
