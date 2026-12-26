
import {
    CheckCircle,
    ShoppingBag
} from "lucide-react";

import type { Order } from "../types";
import { formatCurrency } from "../utils/currency";

interface OrderConfirmationProps {
    order: Order;
    onClose: () => void;
}

export default function OrderConfirmation({
    order,
    onClose
}: OrderConfirmationProps) {

    return (
        <div className="overlay modal-overlay">

            <section
                className="modal confirmation"
                role="dialog"
                aria-modal="true"
                aria-label="Order confirmation"
            >

                <CheckCircle
                    size={72}
                    className="success-icon"
                />

                <h2>Order placed successfully!</h2>

                <p>
                    Thank you for shopping with ShopNest.
                    Your order has been received.
                </p>

                <div className="confirmation-details">

                    <div className="summary-row">
                        <span>Order ID</span>
                        <strong>#{order.id}</strong>
                    </div>

                    <div className="summary-row">
                        <span>Order status</span>
                        <strong>{order.status}</strong>
                    </div>

                    <div className="summary-row">
                        <span>Total amount</span>
                        <strong>
                            {formatCurrency(order.total_amount)}
                        </strong>
                    </div>

                    <div className="summary-row">
                        <span>Order date</span>
                        <strong>
                            {new Date(
                                order.created_at
                            ).toLocaleString()}
                        </strong>
                    </div>

                </div>

                <button
                    className="primary-button full-width"
                    onClick={onClose}
                >
                    <ShoppingBag size={18} />
                    Continue shopping
                </button>

            </section>

        </div>
    );
}
