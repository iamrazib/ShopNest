
CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    image_url TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    customer_name VARCHAR(150) NOT NULL,
    customer_email VARCHAR(150) NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL
        CHECK (total_amount >= 0),
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL
        REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL
        REFERENCES products(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL
        CHECK (unit_price >= 0)
);

CREATE INDEX IF NOT EXISTS idx_products_category
    ON products(category);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id
    ON order_items(order_id);

INSERT INTO products
    (name, description, category, price, stock)
VALUES
    ('Wireless Headphones',
     'Premium wireless headphones with clear sound.',
     'Electronics', 2500.00, 30),

    ('Smart Watch',
     'Smart watch with fitness tracking features.',
     'Electronics', 3500.00, 20),

    ('Laptop Backpack',
     'Durable backpack for laptops and accessories.',
     'Accessories', 1800.00, 40),

    ('Mechanical Keyboard',
     'Mechanical keyboard for work and gaming.',
     'Electronics', 4200.00, 15),

    ('Wireless Mouse',
     'Comfortable wireless optical mouse.',
     'Electronics', 1200.00, 50),

    ('USB-C Hub',
     'Multiport USB-C adapter for laptops.',
     'Accessories', 2200.00, 25),

    ('Water Bottle',
     'Reusable stainless steel water bottle.',
     'Lifestyle', 850.00, 60),

    ('Desk Lamp',
     'Adjustable LED desk lamp.',
     'Lifestyle', 1500.00, 35);
