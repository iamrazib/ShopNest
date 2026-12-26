
import {
    describe,
    test,
    expect,
    vi,
    beforeEach,
    afterEach
} from "vitest";

import {

    getProducts,

    getProductById,

    placeOrder,

    getHealth

} from "../../services/api";

import { mockProducts } from "../fixtures/products";

describe("ShopNest API service", () => {

    const fetchMock = vi.fn<typeof fetch>();

    function jsonResponse(
        body: unknown,
        status = 200
    ) {

        return new Response(

            JSON.stringify(body),

            {

                status,

                headers: {

                    "Content-Type": "application/json"

                }

            }

        );

    }

    const productResponse = {

        success: true,

        count: mockProducts.length,

        data: mockProducts

    };

    beforeEach(() => {

        fetchMock.mockReset();

        vi.stubGlobal("fetch", fetchMock);

    });

    afterEach(() => {

        vi.unstubAllGlobals();

    });

    test("Fetches all products", async () => {

        fetchMock.mockResolvedValue(
            jsonResponse(productResponse)
        );

        const result = await getProducts();

        expect(result).toEqual(productResponse);

        expect(fetchMock).toHaveBeenCalledTimes(1);

        expect(
            String(fetchMock.mock.calls[0][0])
        ).toBe("/api/products");

    });

    test("Fetches a product by ID", async () => {

        const response = {

            success: true,

            data: mockProducts[0]

        };

        fetchMock.mockResolvedValue(
            jsonResponse(response)
        );

        const result = await getProductById(1);

        expect(result).toEqual(response.data);

        expect(
            String(fetchMock.mock.calls[0][0])
        ).toBe("/api/products/1");

    });

    test("Handles nonexistent product", async () => {

        fetchMock.mockResolvedValue(

            jsonResponse({

                success: false,

                message: "Product not found"

            }, 404)

        );

        await expect(
            getProductById(9999)
        ).rejects.toThrow("Product not found");

    });

    test("Submits an order using POST", async () => {

        const payload = {

            customerName: "Razibul Islam",

            customerEmail: "razibul@example.com",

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

        };

        const response = {

            success: true,

            message: "Order placed successfully",

            data: {

                id: 101,

                total_amount: "6800.00",

                status: "pending",

                created_at: "2026-12-26T08:00:00.000Z",

                items: []

            }

        };

        fetchMock.mockResolvedValue(
            jsonResponse(response, 201)
        );

        const result = await placeOrder(payload);

        expect(result).toEqual(response);

        const [url, options] =
            fetchMock.mock.calls[0];

        expect(String(url)).toBe("/api/orders");

        expect(options?.method).toBe("POST");

        expect(
            JSON.parse(String(options?.body))
        ).toEqual(payload);

        const headers = new Headers(
            options?.headers
        );

        expect(
            headers.get("Content-Type")
        ).toContain("application/json");

    });

    test("Handles insufficient stock error", async () => {

        fetchMock.mockResolvedValue(

            jsonResponse({

                success: false,

                message: "Insufficient stock"

            }, 409)

        );

        await expect(

            placeOrder({

                customerName: "Razibul Islam",

                customerEmail: "razibul@example.com",

                items: [

                    {
                        productId: 1,
                        quantity: 100
                    }

                ]

            })

        ).rejects.toThrow("Insufficient stock");

    });

    test("Fetches backend health status", async () => {

        const response = {

            status: "healthy",

            service: "shopnest-backend",

            database: "connected",

            version: "test",

            uptime: 100,

            timestamp: "2026-12-26T08:00:00.000Z"

        };

        fetchMock.mockResolvedValue(
            jsonResponse(response)
        );

        const result = await getHealth();

        expect(result).toEqual(response);

        expect(
            String(fetchMock.mock.calls[0][0])
        ).toBe("/api/health");

    });

    test("Handles unavailable backend", async () => {

        fetchMock.mockResolvedValue(

            jsonResponse({

                success: false,

                message: "Service unavailable"

            }, 503)

        );

        await expect(
            getHealth()
        ).rejects.toThrow("Service unavailable");

    });

    test("Handles network connection failure", async () => {

        fetchMock.mockRejectedValue(
            new Error("Failed to fetch")
        );

        await expect(
            getProducts()
        ).rejects.toThrow();

    });

    test("Handles internal server error", async () => {

        fetchMock.mockResolvedValue(

            jsonResponse({

                success: false,

                message: "Internal server error"

            }, 500)

        );

        await expect(
            getProducts()
        ).rejects.toThrow("Internal server error");

    });

    test("Handles error response without message", async () => {

        fetchMock.mockResolvedValue(

            jsonResponse({

                success: false

            }, 500)

        );

        await expect(
            getProducts()
        ).rejects.toThrow();

    });

    test("Handles invalid JSON response", async () => {

        fetchMock.mockResolvedValue(

            new Response("Invalid JSON", {

                status: 200,

                headers: {

                    "Content-Type": "application/json"

                }

            })

        );

        await expect(
            getProducts()
        ).rejects.toThrow();

    });

});
