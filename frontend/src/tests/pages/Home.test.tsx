
import {
    describe,
    test,
    expect,
    vi,
    beforeEach
} from "vitest";

import {
    render,
    screen,
    within,
    waitFor,
    act
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import App from "../../App";

import {
    getProducts,
    placeOrder
} from "../../services/api";

import { mockProducts } from "../fixtures/products";

vi.mock("../../services/api", () => ({

    getProducts: vi.fn(),

    placeOrder: vi.fn()

}));

const mockedGetProducts = vi.mocked(getProducts);

const mockedPlaceOrder = vi.mocked(placeOrder);

describe("ShopNest Home page integration", () => {

    const productResponse: Awaited<
        ReturnType<typeof getProducts>
    > = {

        success: true,

        count: mockProducts.length,

        data: mockProducts

    };

    const successfulOrder: Awaited<
        ReturnType<typeof placeOrder>
    > = {

        success: true,

        message: "Order placed successfully",

        data: {

            id: 101,

            total_amount: "2500.00",

            status: "pending",

            created_at: "2026-12-26T08:00:00.000Z",

            items: [

                {
                    productId: 1,
                    quantity: 1,
                    unitPrice: "2500.00"
                }

            ]

        }

    };

    async function renderApplication() {

        render(<App />);

        await screen.findByRole("heading", {

            name: "Wireless Headphones"

        });

    }

    async function addHeadphones(
        user: ReturnType<typeof userEvent.setup>
    ) {

        const heading = screen.getByRole("heading", {

            name: "Wireless Headphones"

        });

        const productCard = heading.closest("article");

        if (!productCard) {

            throw new Error("Product card not found");

        }

        await user.click(

            within(productCard).getByRole("button", {

                name: /^add to cart$/i

            })

        );

    }

    async function openCart(
        user: ReturnType<typeof userEvent.setup>
    ) {

        await user.click(

            screen.getByRole("button", {

                name: /shopping cart/i

            })

        );

        return screen.getByRole("dialog", {

            name: /shopping cart/i

        });

    }

    async function openCheckout(
        user: ReturnType<typeof userEvent.setup>
    ) {

        await addHeadphones(user);

        const cart = await openCart(user);

        await user.click(

            within(cart).getByRole("button", {

                name: /proceed to checkout/i

            })

        );

    }

    beforeEach(() => {

        mockedGetProducts.mockReset();

        mockedPlaceOrder.mockReset();

        mockedGetProducts.mockResolvedValue(
            productResponse
        );

        mockedPlaceOrder.mockResolvedValue(
            successfulOrder
        );

    });

    test("Loads products when application initializes", async () => {

        await renderApplication();

        expect(mockedGetProducts).toHaveBeenCalled();

        expect(
            screen.getByRole("heading", {

                name: "Wireless Headphones"

            })
        ).toBeInTheDocument();

        expect(
            screen.getByRole("heading", {

                name: "Laptop Backpack"

            })
        ).toBeInTheDocument();

        expect(
            screen.getByRole("heading", {

                name: "Unavailable Product"

            })
        ).toBeInTheDocument();

    });

    test("Waits for pending product request", async () => {

        let resolveProducts!: (
            value: typeof productResponse
        ) => void;

        mockedGetProducts.mockReturnValue(

            new Promise<typeof productResponse>(
                (resolve) => {

                    resolveProducts = resolve;

                }
            )

        );

        render(<App />);

        expect(
            screen.queryByRole("heading", {

                name: "Wireless Headphones"

            })
        ).not.toBeInTheDocument();

        expect(mockedGetProducts).toHaveBeenCalled();

        await act(async () => {

            resolveProducts(productResponse);

        });

        expect(
            await screen.findByRole("heading", {

                name: "Wireless Headphones"

            })
        ).toBeInTheDocument();

    });

    test("Displays product loading error", async () => {

        mockedGetProducts.mockRejectedValue(

            new Error("Unable to load products")

        );

        render(<App />);

        expect(

            await screen.findByText(
                "Unable to load products"
            )

        ).toBeInTheDocument();

    });

    test("Retries failed product request", async () => {

        const user = userEvent.setup();

        mockedGetProducts.mockRejectedValueOnce(

            new Error("Unable to load products")

        );

        render(<App />);

        await screen.findByText(
            "Unable to load products"
        );

        await user.click(

            screen.getByRole("button", {

                name: /retry|try again/i

            })

        );

        expect(

            await screen.findByRole("heading", {

                name: "Wireless Headphones"

            })

        ).toBeInTheDocument();

        expect(
            mockedGetProducts.mock.calls.length
        ).toBeGreaterThanOrEqual(2);

    });

    test("Searches products by name", async () => {

        const user = userEvent.setup();

        await renderApplication();

        await user.type(

            screen.getByLabelText(/search products/i),

            "Wireless"

        );

        expect(
            screen.getByRole("heading", {

                name: "Wireless Headphones"

            })
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("heading", {

                name: "Laptop Backpack"

            })
        ).not.toBeInTheDocument();

    });

    test("Supports case-insensitive search", async () => {

        const user = userEvent.setup();

        await renderApplication();

        await user.type(

            screen.getByLabelText(/search products/i),

            "WIRELESS"

        );

        expect(
            screen.getByRole("heading", {

                name: "Wireless Headphones"

            })
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("heading", {

                name: "Laptop Backpack"

            })
        ).not.toBeInTheDocument();

    });

    test("Filters products by category", async () => {

        const user = userEvent.setup();

        await renderApplication();

        await user.click(

            screen.getByRole("button", {

                name: /^accessories$/i

            })

        );

        expect(
            screen.getByRole("heading", {

                name: "Laptop Backpack"

            })
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("heading", {

                name: "Wireless Headphones"

            })
        ).not.toBeInTheDocument();

    });

    test("Resets category filter", async () => {

        const user = userEvent.setup();

        await renderApplication();

        await user.click(

            screen.getByRole("button", {

                name: /^accessories$/i

            })

        );

        await user.click(

            screen.getByRole("button", {

                name: /^all$/i

            })

        );

        expect(
            screen.getByRole("heading", {

                name: "Wireless Headphones"

            })
        ).toBeInTheDocument();

        expect(
            screen.getByRole("heading", {

                name: "Laptop Backpack"

            })
        ).toBeInTheDocument();

    });

    test("Displays no products for unmatched search", async () => {

        const user = userEvent.setup();

        await renderApplication();

        await user.type(

            screen.getByLabelText(/search products/i),

            "nonexistent-product-9999"

        );

        expect(
            screen.queryByRole("heading", {

                name: "Wireless Headphones"

            })
        ).not.toBeInTheDocument();

        expect(
            screen.queryByRole("heading", {

                name: "Laptop Backpack"

            })
        ).not.toBeInTheDocument();

        expect(
            screen.queryByRole("heading", {

                name: "Unavailable Product"

            })
        ).not.toBeInTheDocument();

    });

    test("Adds product to shopping cart", async () => {

        const user = userEvent.setup();

        await renderApplication();

        await addHeadphones(user);

        const cart = await openCart(user);

        expect(

            within(cart).getByText(
                "Wireless Headphones"
            )

        ).toBeInTheDocument();

        expect(

            within(cart).getAllByText(
                /^BDT\s+2,500\.00$/
            ).length

        ).toBeGreaterThan(0);

    });

    test("Displays empty shopping cart", async () => {

        const user = userEvent.setup();

        await renderApplication();

        const cart = await openCart(user);

        expect(

            within(cart).getByText(
                /your cart is empty/i
            )

        ).toBeInTheDocument();

    });

    test("Removes product from shopping cart", async () => {

        const user = userEvent.setup();

        await renderApplication();

        await addHeadphones(user);

        const cart = await openCart(user);

        await user.click(

            within(cart).getByRole("button", {

                name: /remove wireless headphones/i

            })

        );

        expect(

            within(cart).getByText(
                /your cart is empty/i
            )

        ).toBeInTheDocument();

    });

    test("Closes shopping cart panel", async () => {

        const user = userEvent.setup();

        await renderApplication();

        const cart = await openCart(user);

        await user.click(

            within(cart).getByRole("button", {

                name: /close cart/i

            })

        );

        expect(

            screen.queryByRole("dialog", {

                name: /shopping cart/i

            })

        ).not.toBeInTheDocument();

    });

    test("Navigates from cart to checkout", async () => {

        const user = userEvent.setup();

        await renderApplication();

        await openCheckout(user);

        expect(

            screen.getByLabelText(/full name/i)

        ).toBeInTheDocument();

        expect(

            screen.getByLabelText(/email address/i)

        ).toBeInTheDocument();

        expect(

            screen.queryByRole("dialog", {

                name: /shopping cart/i

            })

        ).not.toBeInTheDocument();

    });

    test("Closes checkout form", async () => {

        const user = userEvent.setup();

        await renderApplication();

        await openCheckout(user);

        await user.click(

            screen.getByRole("button", {

                name: /close checkout/i

            })

        );

        expect(

            screen.queryByLabelText(/full name/i)

        ).not.toBeInTheDocument();

    });

    test("Completes customer order journey", async () => {

        const user = userEvent.setup();

        await renderApplication();

        await openCheckout(user);

        await user.type(

            screen.getByLabelText(/full name/i),

            "Razibul Islam"

        );

        await user.type(

            screen.getByLabelText(/email address/i),

            "razibul@example.com"

        );

        await user.click(

            screen.getByRole("button", {

                name: /^place order$/i

            })

        );

        expect(

            await screen.findByText(
                "Order placed successfully!"
            )

        ).toBeInTheDocument();

        expect(mockedPlaceOrder).toHaveBeenCalledWith({

            customerName: "Razibul Islam",

            customerEmail: "razibul@example.com",

            items: [

                {
                    productId: 1,
                    quantity: 1
                }

            ]

        });

        expect(

            screen.getByText("#101")

        ).toBeInTheDocument();

        await waitFor(() => {

            expect(
                mockedGetProducts.mock.calls.length
            ).toBeGreaterThanOrEqual(2);

        });

    });

    test("Continues shopping with cleared cart after order", async () => {

        const user = userEvent.setup();

        await renderApplication();

        await openCheckout(user);

        await user.type(

            screen.getByLabelText(/full name/i),

            "Razibul Islam"

        );

        await user.type(

            screen.getByLabelText(/email address/i),

            "razibul@example.com"

        );

        await user.click(

            screen.getByRole("button", {

                name: /^place order$/i

            })

        );

        await screen.findByText(
            "Order placed successfully!"
        );

        await user.click(

            screen.getByRole("button", {

                name: /continue shopping/i

            })

        );

        expect(

            screen.queryByText(
                "Order placed successfully!"
            )

        ).not.toBeInTheDocument();

        const cart = await openCart(user);

        expect(

            within(cart).getByText(
                /your cart is empty/i
            )

        ).toBeInTheDocument();

    });

});
