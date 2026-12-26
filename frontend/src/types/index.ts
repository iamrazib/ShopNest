
export interface Product {
    id: number;
    name: string;
    description: string;
    category: string;
    price: string;
    stock: number;
    image_url: string | null;
}

export interface ProductResponse {
    success: boolean;
    count: number;
    data: Product[];
}

export interface CartItem {
    product: Product;
    quantity: number;
}

export interface OrderItemRequest {
    productId: number;
    quantity: number;
}

export interface OrderRequest {
    customerName: string;
    customerEmail: string;
    items: OrderItemRequest[];
}

export interface OrderItem {
    productId: number;
    quantity: number;
    unitPrice: string;
}

export interface Order {
    id: number;
    total_amount: string;
    status: string;
    created_at: string;
    items: OrderItem[];
}

export interface OrderResponse {
    success: boolean;
    message: string;
    data: Order;
}

export interface HealthResponse {
    status: string;
    service: string;
    database: string;
    version: string;
    uptime: number;
    timestamp: string;
}
