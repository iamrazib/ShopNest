
import { useState } from "react";
import { Package, ShoppingCart } from "lucide-react";

import type { Product } from "../types";
import { formatCurrency } from "../utils/currency";

interface ProductCardProps {
    product: Product;
    cartQuantity: number;
    onAddToCart: (product: Product) => void;
}

export default function ProductCard({
    product,
    cartQuantity,
    onAddToCart
}: ProductCardProps) {

    const [imageFailed, setImageFailed] = useState(false);

    const available = product.stock > 0;

    const limitReached =
        cartQuantity >= Math.min(product.stock, 100);

    return (
        <article className="product-card">

            <div className="product-image">

                {product.image_url && !imageFailed ? (
                    <img
                        src={product.image_url}
                        alt={product.name}
                        loading="lazy"
                        onError={() => setImageFailed(true)}
                    />
                ) : (
                    <Package
                        size={72}
                        strokeWidth={1.2}
                    />
                )}

            </div>

            <div className="product-content">

                <span className="category-label">
                    {product.category}
                </span>

                <h3>{product.name}</h3>

                <p className="product-description">
                    {product.description}
                </p>

                <span className={
                    available
                        ? "stock-available"
                        : "stock-unavailable"
                }>
                    {available
                        ? `${product.stock} in stock`
                        : "Out of stock"}
                </span>

                <div className="product-price">
                    {formatCurrency(product.price)}
                </div>

                <button
                    className="primary-button full-width"
                    disabled={!available || limitReached}
                    onClick={() => onAddToCart(product)}
                >
                    <ShoppingCart size={18} />

                    {!available
                        ? "Out of stock"
                        : limitReached
                            ? "Maximum quantity added"
                            : "Add to cart"}
                </button>

            </div>
        </article>
    );
}
