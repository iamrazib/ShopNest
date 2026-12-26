
import type {
    Product,
    ProductResponse,
    OrderRequest,
    OrderResponse,
    HealthResponse
} from "../types";

const API_BASE_URL = "/api";

async function request<T>(
    endpoint: string,
    options?: RequestInit
): Promise<T> {

    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        options
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "Something went wrong"
        );
    }

    return data as T;
}

export async function getProducts(
    category?: string,
    search?: string
): Promise<ProductResponse> {

    const params = new URLSearchParams();

    if (category && category !== "All") {
        params.set("category", category);
    }

    if (search?.trim()) {
        params.set("search", search.trim());
    }

    const query = params.toString();

    return request<ProductResponse>(
        `/products${query ? `?${query}` : ""}`
    );
}

export async function getProductById(
    id: number
): Promise<Product> {

    const response = await request<{
        success: boolean;
        data: Product;
    }>(`/products/${id}`);

    return response.data;
}

export async function placeOrder(
    order: OrderRequest
): Promise<OrderResponse> {

    return request<OrderResponse>("/orders", {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(order)
    });
}

export async function getHealth():
    Promise<HealthResponse> {

    return request<HealthResponse>("/health");
}
