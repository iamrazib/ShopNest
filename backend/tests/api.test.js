
import {
    describe,
    test,
    before,
    after
} from "node:test";

import assert from "node:assert/strict";
import request from "supertest";

// Set test environment before importing the application.
process.env.NODE_ENV = "test";
process.env.POSTGRES_DB = "shopnest_test";
process.env.APP_VERSION = "test";

const { default: app } =
    await import("../src/app.js");

const { default: pool } =
    await import("../src/config/database.js");



async function restoreTestData(orderId, initialStock) {

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        if (orderId) {
            await client.query(
                "DELETE FROM order_items WHERE order_id = $1",
                [orderId]
            );
            await client.query(
                "DELETE FROM orders WHERE id = $1",
                [orderId]
            );
        }

        for (const product of initialStock.rows) {
            await client.query(
                "UPDATE products SET stock = $1 WHERE id = $2",
                [product.stock, product.id]
            );
        }
        await client.query("COMMIT");

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}
    

before(async () => {

    const result = await pool.query(
        "SELECT current_database() AS database"
    );

    assert.equal(
        result.rows[0].database,
        "shopnest_test",
        "Tests must use the isolated test database"
    );

});

after(async () => {
    await pool.end();
});

describe("ShopNest Health API", () => {

    test("GET /api/health returns healthy status", async () => {

        const response = await request(app)
            .get("/api/health")
            .expect(200);

        assert.equal(response.body.status, "healthy");

        assert.equal(
            response.body.database,
            "connected"
        );

        assert.equal(
            response.body.service,
            "shopnest-backend"
        );

    });

    test("GET /api/version returns test version", async () => {

        const response = await request(app)
            .get("/api/version")
            .expect(200);

        assert.equal(
            response.body.application,
            "ShopNest"
        );

        assert.equal(
            response.body.version,
            "test"
        );

        assert.equal(
            response.body.environment,
            "test"
        );

    });

});

describe("ShopNest Product API", () => {

    test("GET /api/products returns eight products", async () => {

        const response = await request(app)
            .get("/api/products")
            .expect(200);

        assert.equal(response.body.success, true);
        assert.equal(response.body.count, 8);
        assert.equal(response.body.data.length, 8);

    });

    test("GET /api/products/1 returns a product", async () => {

        const response = await request(app)
            .get("/api/products/1")
            .expect(200);

        assert.equal(response.body.success, true);
        assert.equal(response.body.data.id, 1);

        assert.equal(
            response.body.data.name,
            "Wireless Headphones"
        );

    });

    test("Category filtering returns Electronics", async () => {

        const response = await request(app)
            .get("/api/products")
            .query({ category: "Electronics" })
            .expect(200);

        assert.equal(response.body.count, 4);

        assert.ok(
            response.body.data.every(
                product =>
                    product.category === "Electronics"
            )
        );

    });

    test("Product search returns matching products", async () => {

        const response = await request(app)
            .get("/api/products")
            .query({ search: "Wireless" })
            .expect(200);

        assert.equal(response.body.count, 2);

        assert.ok(
            response.body.data.every(
                product =>
                    product.name.toLowerCase()
                        .includes("wireless")
            )
        );

    });

    test("Nonexistent product returns 404", async () => {

        const response = await request(app)
            .get("/api/products/9999")
            .expect(404);

        assert.equal(response.body.success, false);

    });

    test("Invalid product ID returns 400", async () => {

        const response = await request(app)
            .get("/api/products/abc")
            .expect(400);

        assert.equal(response.body.success, false);

    });

});

describe("ShopNest Order API", () => {

    test("Creates order and updates stock correctly", async () => {

        const initialStock = await pool.query(
            `SELECT id, stock
             FROM products
             WHERE id IN (1, 3)
             ORDER BY id`
        );

        let orderId;

        try {

            const response = await request(app)
                .post("/api/orders")
                .send({
                    customerName: "Automated Test",
                    customerEmail: "test@example.com",
                    items: [
                        {
                            productId: 1,
                            quantity: 2
                        },
                        {
                            productId: 3,
                            quantity: 1
                        }
                    ]
                });

            orderId = response.body.data?.id;

            assert.equal(response.status, 201);
            assert.equal(response.body.success, true);

            assert.equal(
                Number(response.body.data.total_amount),
                6800
            );

            assert.equal(
                response.body.data.status,
                "pending"
            );

            const savedOrder = await pool.query(
                `SELECT id, total_amount, status
                 FROM orders
                 WHERE id = $1`,
                [orderId]
            );

            assert.equal(savedOrder.rowCount, 1);

            assert.equal(
                Number(savedOrder.rows[0].total_amount),
                6800
            );

            const updatedStock = await pool.query(
                `SELECT id, stock
                 FROM products
                 WHERE id IN (1, 3)
                 ORDER BY id`
            );

            assert.equal(
                updatedStock.rows[0].stock,
                initialStock.rows[0].stock - 2
            );

            assert.equal(
                updatedStock.rows[1].stock,
                initialStock.rows[1].stock - 1
            );

            const orderResponse = await request(app)
                .get(`/api/orders/${orderId}`)
                .expect(200);

            assert.equal(
                orderResponse.body.data.id,
                orderId
            );

            assert.equal(
                orderResponse.body.data.items.length,
                2
            );

        } finally {
            await restoreTestData(orderId, initialStock);
        }

    });

    test("Rejects order with empty items", async () => {

        const response = await request(app)
            .post("/api/orders")
            .send({
                customerName: "Test Customer",
                customerEmail: "test@example.com",
                items: []
            })
            .expect(400);

        assert.equal(response.body.success, false);

    });

    test("Rejects invalid email address", async () => {

        const response = await request(app)
            .post("/api/orders")
            .send({
                customerName: "Test Customer",
                customerEmail: "invalid-email",
                items: [
                    {
                        productId: 1,
                        quantity: 1
                    }
                ]
            })
            .expect(400);

        assert.equal(response.body.success, false);

    });

    test("Rejects negative product quantity", async () => {

        const response = await request(app)
            .post("/api/orders")
            .send({
                customerName: "Test Customer",
                customerEmail: "test@example.com",
                items: [
                    {
                        productId: 1,
                        quantity: -1
                    }
                ]
            })
            .expect(400);

        assert.equal(response.body.success, false);

    });

    test("Rejects duplicate products", async () => {

        const response = await request(app)
            .post("/api/orders")
            .send({
                customerName: "Test Customer",
                customerEmail: "test@example.com",
                items: [
                    {
                        productId: 1,
                        quantity: 1
                    },
                    {
                        productId: 1,
                        quantity: 2
                    }
                ]
            })
            .expect(400);

        assert.equal(response.body.success, false);

    });

    test("Rejects nonexistent product", async () => {

        const response = await request(app)
            .post("/api/orders")
            .send({
                customerName: "Test Customer",
                customerEmail: "test@example.com",
                items: [
                    {
                        productId: 9999,
                        quantity: 1
                    }
                ]
            })
            .expect(404);

        assert.equal(response.body.success, false);

    });

    test("Rejects insufficient stock and rolls back", async () => {

        const original = await pool.query(
            "SELECT stock FROM products WHERE id = 3"
        );

        const originalStock = original.rows[0].stock;

        try {

            await pool.query(
                "UPDATE products SET stock = 0 WHERE id = 3"
            );

            const beforeStock = await pool.query(
                "SELECT stock FROM products WHERE id = 1"
            );

            const beforeOrders = await pool.query(
                "SELECT COUNT(*) FROM orders"
            );

            const response = await request(app)
                .post("/api/orders")
                .send({
                    customerName: "Stock Test",
                    customerEmail: "test@example.com",
                    items: [
                        {
                            productId: 1,
                            quantity: 1
                        },
                        {
                            productId: 3,
                            quantity: 1
                        }
                    ]
                })
                .expect(409);

            assert.equal(response.body.success, false);

            const afterStock = await pool.query(
                "SELECT stock FROM products WHERE id = 1"
            );

            const afterOrders = await pool.query(
                "SELECT COUNT(*) FROM orders"
            );

            assert.equal(
                afterStock.rows[0].stock,
                beforeStock.rows[0].stock
            );

            assert.equal(
                afterOrders.rows[0].count,
                beforeOrders.rows[0].count
            );

        } finally {

            await pool.query(
                "UPDATE products SET stock = $1 WHERE id = 3",
                [originalStock]
            );

        }

    });

    test("Nonexistent order returns 404", async () => {

        const response = await request(app)
            .get("/api/orders/2147483647")
            .expect(404);

        assert.equal(response.body.success, false);

    });

});

describe("ShopNest Error Handling", () => {

    test("Unknown API endpoint returns 404", async () => {

        const response = await request(app)
            .get("/api/unknown")
            .expect(404);

        assert.equal(response.body.success, false);

    });

});
