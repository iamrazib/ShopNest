
import pool from "../config/database.js";

function businessError(message, statusCode = 400) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

export async function createOrder(orderData) {

    const { customerName, customerEmail, items } = orderData;

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        let totalInCents = 0;
        const orderItems = [];

        // Consistent locking order reduces deadlock risk.
        const sortedItems = [...items].sort(
            (a, b) => a.productId - b.productId
        );

        for (const item of sortedItems) {

            const result = await client.query(
                `SELECT id, name, price, stock
                 FROM products
                 WHERE id = $1
                 FOR UPDATE`,
                [item.productId]
            );

            if (result.rowCount === 0) {
                throw businessError(
                    `Product ${item.productId} not found`,
                    404
                );
            }

            const product = result.rows[0];

            if (product.stock < item.quantity) {
                throw businessError(
                    `Insufficient stock for ${product.name}`,
                    409
                );
            }

            const priceInCents = Math.round(
                Number(product.price) * 100
            );

            totalInCents += priceInCents * item.quantity;

            if (totalInCents > 999999999999) {
                throw businessError("Order total exceeds limit");
            }

            orderItems.push({
                productId: product.id,
                quantity: item.quantity,
                unitPrice: product.price
            });

            await client.query(
                `UPDATE products
                 SET stock = stock - $1
                 WHERE id = $2`,
                [item.quantity, product.id]
            );
        }

        const totalAmount = (totalInCents / 100).toFixed(2);

        const orderResult = await client.query(
            `INSERT INTO orders
                (customer_name, customer_email, total_amount)
             VALUES ($1, $2, $3)
             RETURNING id, total_amount, status, created_at`,
            [customerName, customerEmail, totalAmount]
        );

        const order = orderResult.rows[0];

        for (const item of orderItems) {
            await client.query(
                `INSERT INTO order_items
                    (order_id, product_id, quantity, unit_price)
                 VALUES ($1, $2, $3, $4)`,
                [
                    order.id,
                    item.productId,
                    item.quantity,
                    item.unitPrice
                ]
            );
        }

        await client.query("COMMIT");

        return {
            ...order,
            items: orderItems
        };

    } catch (error) {

        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
}

export async function findOrderById(id) {

    const orderResult = await pool.query(
        `SELECT id, total_amount, status, created_at
         FROM orders
         WHERE id = $1`,
        [id]
    );

    if (orderResult.rowCount === 0) {
        return null;
    }

    const itemsResult = await pool.query(
        `SELECT oi.product_id, p.name,
                oi.quantity, oi.unit_price
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = $1
         ORDER BY oi.id`,
        [id]
    );

    return {
        ...orderResult.rows[0],
        items: itemsResult.rows
    };
}
