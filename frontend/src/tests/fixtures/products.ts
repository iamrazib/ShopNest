
import type { Product } from "../../types";

export const mockProducts: Product[] = [

    {
        id: 1,
        name: "Wireless Headphones",
        description: "High-quality wireless headphones",
        price: "2500.00",
        category: "Electronics",
        stock: 30,
        image_url: ""
    },

    {
        id: 3,
        name: "Laptop Backpack",
        description: "Durable laptop backpack",
        price: "1800.00",
        category: "Accessories",
        stock: 40,
        image_url: ""
    },

    {
        id: 99,
        name: "Unavailable Product",
        description: "Out-of-stock test product",
        price: "500.00",
        category: "Electronics",
        stock: 0,
        image_url: ""
    }

];
