
import { useState } from "react";

import type {
    Product,
    CartItem
} from "../types";

export function useCart() {

    const [items, setItems] = useState<CartItem[]>([]);

    function addToCart(product: Product) {

        if (product.stock <= 0) return;

        setItems(previous => {

            const existing = previous.find(
                item => item.product.id === product.id
            );

            if (existing) {

                return previous.map(item =>

                    item.product.id === product.id

                        ? {
                            product,
                            quantity: Math.min(
                                item.quantity + 1,
                                product.stock,
                                100
                            )
                        }

                        : item
                );
            }

            return [
                ...previous,
                {
                    product,
                    quantity: 1
                }
            ];
        });
    }

    function removeFromCart(productId: number) {

        setItems(previous =>
            previous.filter(
                item => item.product.id !== productId
            )
        );
    }

    function updateQuantity(
        productId: number,
        quantity: number
    ) {

        if (!Number.isSafeInteger(quantity)) return;

        if (quantity <= 0) {
            removeFromCart(productId);
            return;
        }

        setItems(previous =>
            previous.map(item =>

                item.product.id === productId

                    ? {
                        ...item,
                        quantity: Math.min(
                            quantity,
                            item.product.stock,
                            100
                        )
                    }

                    : item
            )
        );
    }

    function clearCart() {
        setItems([]);
    }

    const totalItems = items.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const totalAmount = items.reduce(
        (total, item) =>
            total +
            Math.round(Number(item.product.price) * 100)
            * item.quantity,
        0
    ) / 100;

    return {
        items,
        totalItems,
        totalAmount,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart
    };
}
