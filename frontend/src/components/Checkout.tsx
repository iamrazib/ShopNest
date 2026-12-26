
import { useState, useRef } from "react";
import type { FormEvent } from "react";

import {
    X,
    LoaderCircle,
    ShieldCheck
} from "lucide-react";

import type {
    CartItem,
    Order
} from "../types";

import { placeOrder } from "../services/api";
import { formatCurrency } from "../utils/currency";

interface CheckoutProps {
    items: CartItem[];
    totalAmount: number;
    onClose: () => void;
    onSuccess: (order: Order) => void;
}

export default function Checkout({
    items,
    totalAmount,
    onClose,
    onSuccess
}: CheckoutProps) {

    const [customerName, setCustomerName] = useState("");
    const [customerEmail, setCustomerEmail] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const submissionLock = useRef(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {

        event.preventDefault();

        if (submissionLock.current || items.length === 0) {
            return;
        }

        if (!customerName.trim()) {
            setError("Please enter your name.");
            return;
        }

        submissionLock.current = true;

        setSubmitting(true);
        setError("");

        try {

            const response = await placeOrder({

                customerName: customerName.trim(),

                customerEmail: customerEmail.trim(),

                items: items.map(item => ({
                    productId: item.product.id,
                    quantity: item.quantity
                }))

            });

            onSuccess(response.data);

        } catch (err) {

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to place order."
            );

        } finally {

            submissionLock.current = false;
            setSubmitting(false);

        }
    }

    return (
        <div className="overlay modal-overlay">

            <section
                className="modal"
                role="dialog"
                aria-modal="true"
                aria-label="Checkout"
            >

                <div className="panel-header">

                    <h2>Checkout</h2>

                    <button
                        className="icon-button"
                        aria-label="Close checkout"
                        disabled={submitting}
                        onClick={onClose}
                    >
                        <X />
                    </button>

                </div>

                <form
                    className="checkout-form"
                    onSubmit={handleSubmit}
                >

                    <h3>Customer information</h3>

                    <label htmlFor="customerName">
                        Full name
                    </label>

                    <input
                        id="customerName"
                        type="text"
                        placeholder="Enter your full name"
                        autoComplete="name"
                        required
                        maxLength={150}
                        disabled={submitting}
                        value={customerName}
                        onChange={event =>
                            setCustomerName(event.target.value)
                        }
                    />

                    <label htmlFor="customerEmail">
                        Email address
                    </label>

                    <input
                        id="customerEmail"
                        type="email"
                        placeholder="Enter your email"
                        autoComplete="email"
                        required
                        maxLength={150}
                        disabled={submitting}
                        value={customerEmail}
                        onChange={event =>
                            setCustomerEmail(event.target.value)
                        }
                    />

                    <div className="checkout-summary">

                        <h3>Order summary</h3>

                        {items.map(item => (

                            <div
                                className="summary-row"
                                key={item.product.id}
                            >
                                <span>
                                    {item.product.name}
                                    {" × "}
                                    {item.quantity}
                                </span>

                                <strong>
                                    {formatCurrency(
                                        Number(item.product.price)
                                        * item.quantity
                                    )}
                                </strong>
                            </div>

                        ))}

                        <div className="summary-row total-row">
                            <strong>Estimated total</strong>

                            <strong>
                                {formatCurrency(totalAmount)}
                            </strong>
                        </div>

                    </div>

                    {error && (
                        <div
                            className="error-message"
                            role="alert"
                        >
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="primary-button full-width"
                        disabled={submitting || items.length === 0}
                    >

                        {submitting ? (
                            <>
                                <LoaderCircle
                                    className="spinner"
                                    size={20}
                                />
                                Processing order...
                            </>
                        ) : (
                            <>
                                <ShieldCheck size={20} />
                                Place order
                            </>
                        )}

                    </button>

                </form>

            </section>

        </div>
    );
}
