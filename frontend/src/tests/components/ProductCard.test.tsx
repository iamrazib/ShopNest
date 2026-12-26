
import {
    describe,
    test,
    expect,
    vi
} from "vitest";

import {
    render,
    screen,
    fireEvent
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import ProductCard from "../../components/ProductCard";

import { mockProducts } from "../fixtures/products";

//import { formatCurrency } from "../../utils/currency";

describe("ProductCard component", () => {

    const product = mockProducts[0];

    test("Displays product information", () => {

        render(
            <ProductCard
                product={product}
                cartQuantity={0}
                onAddToCart={vi.fn()}
            />
        );

        expect(
            screen.getByText(product.name)
        ).toBeInTheDocument();

        expect(
            screen.getByText(product.description)
        ).toBeInTheDocument();

        expect(
            screen.getByText(/BDT\s+2,500\.00/)
        ).toBeInTheDocument();

        expect(
            screen.getByText("30 in stock")
        ).toBeInTheDocument();

    });

    test("Adds product to cart", async () => {

        const user = userEvent.setup();

        const onAddToCart = vi.fn();

        render(
            <ProductCard
                product={product}
                cartQuantity={0}
                onAddToCart={onAddToCart}
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: /add to cart/i
            })
        );

        expect(
            onAddToCart
        ).toHaveBeenCalledWith(product);

    });

    test("Disables out-of-stock product", () => {

        render(
            <ProductCard
                product={mockProducts[2]}
                cartQuantity={0}
                onAddToCart={vi.fn()}
            />
        );

        expect(
            screen.getByRole("button", {
                name: /out of stock/i
            })
        ).toBeDisabled();

    });

    test("Prevents exceeding available stock", () => {

        render(
            <ProductCard
                product={product}
                cartQuantity={30}
                onAddToCart={vi.fn()}
            />
        );

        expect(
            screen.getByRole("button", {
                name: /maximum quantity added/i
            })
        ).toBeDisabled();

    });

    test("Enforces maximum quantity of 100", () => {

        render(
            <ProductCard
                product={{
                    ...product,
                    stock: 150
                }}
                cartQuantity={100}
                onAddToCart={vi.fn()}
            />
        );

        expect(
            screen.getByRole("button", {
                name: /maximum quantity added/i
            })
        ).toBeDisabled();

    });


    test("Displays product image when image URL exists", () => {

        const product = {

            ...mockProducts[0],

            image_url: "/images/headphones.jpg"

        };

        render(

            <ProductCard

                product={product}

                cartQuantity={0}

                onAddToCart={vi.fn()}

            />

        );

        const image = screen.getByRole("img", {

            name: product.name

        });

        expect(image).toBeInTheDocument();

        expect(image).toHaveAttribute(

            "src",

            "/images/headphones.jpg"

        );

    });

    test("Displays fallback when product image fails", () => {

        const product = {

            ...mockProducts[0],

            image_url: "/images/missing-product.jpg"

        };

        const { container } = render(

            <ProductCard

                product={product}

                cartQuantity={0}

                onAddToCart={vi.fn()}

            />

        );

        const image = screen.getByRole("img", {

            name: product.name

        });

        fireEvent.error(image);

        expect(

            screen.queryByRole("img", {

                name: product.name

            })

        ).not.toBeInTheDocument();

        expect(

            container.querySelector(
                ".product-image svg"
            )

        ).toBeInTheDocument();

    });


});
