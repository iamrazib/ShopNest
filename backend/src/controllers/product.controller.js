
import pool from "../config/database.js";

export async function getProducts(req, res, next) {
    try {
        const { category, search } = req.query;

        let query = `
            SELECT id, name, description, category,
                   price, stock, image_url
            FROM products
            WHERE 1 = 1
        `;

        const values = [];

        if (category) {
            values.push(category);
            query += ` AND category = $${values.length}`;
        }

        if (search) {
            values.push(`%${search}%`);
            query += ` AND name ILIKE $${values.length}`;
        }

        query += " ORDER BY id";

        const result = await pool.query(query, values);

        res.status(200).json({
            success: true,
            count: result.rowCount,
            data: result.rows
        });

    } catch (error) {
        next(error);
    }
}

export async function getProductById(req, res, next) {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0 ||
            id > 2147483647) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const result = await pool.query(
            "SELECT * FROM products WHERE id = $1",
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.status(200).json({
            success: true,
            data: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
}
