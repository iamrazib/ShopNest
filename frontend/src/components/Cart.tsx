
import {
    X,
    Plus,
    Minus,
    Trash2,
    ShoppingBag,
    ArrowRight
} from "lucide-react";

import type { CartItem } from "../types";
import { formatCurrency } from "../utils/currency";

interface CartProps {
    items: CartItem[];
    totalAmount: number;
    onClose: () => void;
    onRemove: (productId: number) => void;
    onUpdateQuantity: (
        productId: number,
        quantity: number
    ) => void;
    onCheckout: () => void;
}

export default function Cart({
    items,
    totalAmount,
    onClose,
    onRemove,
    onUpdateQuantity,
    onCheckout
}: CartProps) {

    return (
        <div className="overlay">

            <aside
                className="cart-panel"
                role="dialog"
                aria-modal="true"
                aria-label="Shopping cart"
            >

                <div className="panel-header">
                    <h2>Shopping Cart</h2>

                    <button
                        className="icon-button"
                        aria-label="Close cart"
                        onClick={onClose}
                    >
                        <X />
                    </button>
                </div>

                <div className="cart-items">

                    {items.length === 0 ? (

                        <div className="empty-state">
                            <ShoppingBag size={64} />
                            <h3>Your cart is empty</h3>
                            <p>Add products to get started.</p>

                            <button
                                className="primary-button"
                                onClick={onClose}
                            >
                                Continue shopping
                            </button>
                        </div>

                    ) : (

                        items.map(({ product, quantity }) => (

                            <div
                                className="cart-item"
                                key={product.id}
                            >

                                <div className="cart-item-details">

                                    <h3>{product.name}</h3>

                                    <p>
                                        {formatCurrency(
                                            product.price
                                        )}
                                    </p>

                                    <div className="quantity-control">

                                        <button
                                            aria-label="Decrease quantity"
                                            onClick={() =>
                                                onUpdateQuantity(
                                                    product.id,
                                                    quantity - 1
                                                )
                                            }
                                        >
                                            <Minus size={16} />
                                        </button>

                                        <span>{quantity}</span>

                                        <button
                                            aria-label="Increase quantity"
                                            disabled={
                                                quantity >= Math.min(
                                                    product.stock,
                                                    100
                                                )
                                            }
                                            onClick={() =>
                                                onUpdateQuantity(
                                                    product.id,
                                                    quantity + 1
                                                )
                                            }
                                        >
                                            <Plus size={16} />
                                        </button>

                                    </div>
                                </div>

                                <div className="cart-item-actions">

                                    <strong>
                                        {formatCurrency(
                                            Number(product.price)
                                            * quantity
                                        )}
                                    </strong>

                                    <button
                                        className="remove-button"
                                        aria-label={`Remove ${product.name}`}
                                        onClick={() =>
                                            onRemove(product.id)
                                        }
                                    >
                                        <Trash2 size={18} />
                                    </button>

                                </div>

                            </div>

                        ))

                    )}

                </div>

                {items.length > 0 && (

                    <div className="cart-summary">

                        <div className="summary-row">
                            <span>Subtotal</span>
                            <strong>
                                {formatCurrency(totalAmount)}
                            </strong>
                        </div>

                        <button
                            className="primary-button full-width"
                            onClick={onCheckout}
                        >
                            Proceed to checkout
                            <ArrowRight size={18} />
                        </button>

                    </div>

                )}

            </aside>

        </div>
    );
}
