
import {
    createOrder,
    findOrderById
} from "../services/order.service.js";

export async function placeOrder(req, res, next) {

    try {
        const {
            customerName,
            customerEmail,
            items
        } = req.body || {};

        if (
            typeof customerName !== "string" ||
            !customerName.trim() ||
            customerName.trim().length > 150 ||
            typeof customerEmail !== "string" ||
            customerEmail.length > 150 ||
            !Array.isArray(items) ||
            items.length === 0 ||
            items.length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid order details"
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(customerEmail.trim())) {
            return res.status(400).json({
                success: false,
                message: "Invalid email address"
            });
        }

        const productIds = new Set();

        for (const item of items) {

            if (
                !item ||
                !Number.isSafeInteger(item.productId) ||
                item.productId <= 0 ||
                item.productId > 2147483647 ||
                !Number.isSafeInteger(item.quantity) ||
                item.quantity <= 0 ||
                item.quantity > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product ID or quantity"
                });
            }

            if (productIds.has(item.productId)) {
                return res.status(400).json({
                    success: false,
                    message: "Duplicate product in order"
                });
            }

            productIds.add(item.productId);
        }

        const order = await createOrder({
            customerName: customerName.trim(),
            customerEmail: customerEmail.trim(),
            items
        });

        res.status(201).json({
            success: true,
            message: "Order placed successfully",
            data: order
        });

    } catch (error) {
        next(error);
    }
}

export async function getOrder(req, res, next) {

    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0 ||
            id > 2147483647) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const order = await findOrderById(id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        res.status(200).json({
            success: true,
            data: order
        });

    } catch (error) {
        next(error);
    }
}
