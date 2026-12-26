
import {
    describe,
    test,
    expect
} from "vitest";

import {
    renderHook,
    act
} from "@testing-library/react";

import { useCart } from "../../hooks/useCart";

import { mockProducts } from "../fixtures/products";

describe("useCart hook", () => {

    const headphones = mockProducts[0];

    const backpack = mockProducts[1];

    const unavailableProduct = mockProducts[2];

    test("Initializes an empty shopping cart", () => {

        const { result } = renderHook(() => useCart());

        expect(result.current.items).toEqual([]);

        expect(result.current.totalItems).toBe(0);

        expect(result.current.totalAmount).toBe(0);

    });

    test("Adds a product to the shopping cart", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart(headphones);

        });

        expect(result.current.items).toHaveLength(1);

        expect(result.current.items[0].product.id).toBe(1);

        expect(result.current.items[0].quantity).toBe(1);

        expect(result.current.totalItems).toBe(1);

        expect(result.current.totalAmount).toBe(2500);

    });

    test("Increases quantity for an existing product", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart(headphones);

            result.current.addToCart(headphones);

        });

        expect(result.current.items).toHaveLength(1);

        expect(result.current.items[0].quantity).toBe(2);

        expect(result.current.totalItems).toBe(2);

        expect(result.current.totalAmount).toBe(5000);

    });

    test("Adds multiple different products", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart(headphones);

            result.current.addToCart(backpack);

        });

        expect(result.current.items).toHaveLength(2);

        expect(result.current.totalItems).toBe(2);

        expect(result.current.totalAmount).toBe(4300);

    });

    test("Calculates total amount for multiple quantities", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart(headphones);

            result.current.addToCart(headphones);

            result.current.addToCart(backpack);

        });

        expect(result.current.totalItems).toBe(3);

        expect(result.current.totalAmount).toBe(6800);

    });

    test("Rejects out-of-stock products", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart(unavailableProduct);

        });

        expect(result.current.items).toHaveLength(0);

        expect(result.current.totalItems).toBe(0);

        expect(result.current.totalAmount).toBe(0);

    });

    test("Prevents adding more than available stock", () => {

        const { result } = renderHook(() => useCart());

        const limitedProduct = {

            ...headphones,

            stock: 2

        };

        act(() => {

            result.current.addToCart(limitedProduct);

            result.current.addToCart(limitedProduct);

            result.current.addToCart(limitedProduct);

        });

        expect(result.current.items[0].quantity).toBe(2);

        expect(result.current.totalItems).toBe(2);

        expect(result.current.totalAmount).toBe(5000);

    });

    test("Enforces maximum quantity of 100", () => {

        const { result } = renderHook(() => useCart());

        const highStockProduct = {

            ...headphones,

            stock: 150

        };

        act(() => {

            for (let i = 0; i < 105; i++) {

                result.current.addToCart(highStockProduct);

            }

        });

        expect(result.current.items[0].quantity).toBe(100);

        expect(result.current.totalItems).toBe(100);

    });

    test("Updates product quantity", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart(headphones);

        });

        act(() => {

            result.current.updateQuantity(1, 5);

        });

        expect(result.current.items[0].quantity).toBe(5);

        expect(result.current.totalItems).toBe(5);

        expect(result.current.totalAmount).toBe(12500);

    });

    test("Limits updated quantity to available stock", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart(headphones);

        });

        act(() => {

            result.current.updateQuantity(1, 50);

        });

        expect(result.current.items[0].quantity).toBe(30);

        expect(result.current.totalItems).toBe(30);

    });

    test("Limits updated quantity to maximum of 100", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart({

                ...headphones,

                stock: 150

            });

        });

        act(() => {

            result.current.updateQuantity(1, 120);

        });

        expect(result.current.items[0].quantity).toBe(100);

    });

    test("Removes product when quantity becomes zero", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart(headphones);

        });

        act(() => {

            result.current.updateQuantity(1, 0);

        });

        expect(result.current.items).toHaveLength(0);

        expect(result.current.totalAmount).toBe(0);

    });

    test("Removes product when quantity becomes negative", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart(headphones);

        });

        act(() => {

            result.current.updateQuantity(1, -1);

        });

        expect(result.current.items).toHaveLength(0);

    });

    test("Rejects non-integer quantities", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart(headphones);

        });

        act(() => {

            result.current.updateQuantity(1, 2.5);

        });

        expect(result.current.items[0].quantity).toBe(1);

    });

    test("Ignores quantity update for nonexistent product", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart(headphones);

        });

        act(() => {

            result.current.updateQuantity(9999, 5);

        });

        expect(result.current.items).toHaveLength(1);

        expect(result.current.items[0].quantity).toBe(1);

    });

    test("Removes a selected product from the cart", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart(headphones);

            result.current.addToCart(backpack);

        });

        act(() => {

            result.current.removeFromCart(1);

        });

        expect(result.current.items).toHaveLength(1);

        expect(result.current.items[0].product.id).toBe(3);

        expect(result.current.totalAmount).toBe(1800);

    });

    test("Clears all shopping cart items", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart(headphones);

            result.current.addToCart(backpack);

        });

        act(() => {

            result.current.clearCart();

        });

        expect(result.current.items).toEqual([]);

        expect(result.current.totalItems).toBe(0);

        expect(result.current.totalAmount).toBe(0);

    });

    test("Calculates decimal prices accurately", () => {

        const { result } = renderHook(() => useCart());

        act(() => {

            result.current.addToCart({

                ...headphones,

                price: "0.10"

            });

            result.current.addToCart({

                ...backpack,

                price: "0.20"

            });

        });

        expect(result.current.totalAmount).toBe(0.30);

    });

});
