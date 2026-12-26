
import {
    describe,
    test,
    expect,
    vi
} from "vitest";

import {
    render,
    screen
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";
import Cart from "../../components/Cart";
import { mockProducts } from "../fixtures/products";

//import { formatCurrency } from "../../utils/currency";

describe("Cart component", () => {

    const items = [
        {
            product: mockProducts[0],
            quantity: 2
        },
        {
            product: mockProducts[1],
            quantity: 1
        }
    ];

    function createProps() {

        return {

            items,

            totalAmount: 6800,

            onClose: vi.fn(),

            onRemove: vi.fn(),

            onUpdateQuantity: vi.fn(),

            onCheckout: vi.fn()

        };

    }

    test("Displays empty cart message", () => {

        render(
            <Cart
                {...createProps()}
                items={[]}
                totalAmount={0}
            />
        );

        expect(
            screen.getByText("Your cart is empty")
        ).toBeInTheDocument();

    });

    test("Displays products and subtotal", () => {

        render(
            <Cart {...createProps()} />
        );

        expect(
            screen.getByText("Wireless Headphones")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Laptop Backpack")
        ).toBeInTheDocument();

        expect(
            screen.getByText(/BDT\s+6,800\.00/)
        ).toBeInTheDocument();

    });

    test("Increases product quantity", async () => {

        const user = userEvent.setup();

        const props = createProps();

        render(<Cart {...props} />);

        await user.click(
            screen.getAllByRole("button", {
                name: "Increase quantity"
            })[0]
        );

        expect(
            props.onUpdateQuantity
        ).toHaveBeenCalledWith(1, 3);

    });

    test("Decreases product quantity", async () => {

        const user = userEvent.setup();

        const props = createProps();

        render(<Cart {...props} />);

        await user.click(
            screen.getAllByRole("button", {
                name: "Decrease quantity"
            })[0]
        );

        expect(
            props.onUpdateQuantity
        ).toHaveBeenCalledWith(1, 1);

    });

    test("Removes a product", async () => {

        const user = userEvent.setup();

        const props = createProps();

        render(<Cart {...props} />);

        await user.click(
            screen.getByRole("button", {
                name: "Remove Wireless Headphones"
            })
        );

        expect(
            props.onRemove
        ).toHaveBeenCalledWith(1);

    });

    test("Proceeds to checkout", async () => {

        const user = userEvent.setup();

        const props = createProps();

        render(<Cart {...props} />);

        await user.click(
            screen.getByRole("button", {
                name: /proceed to checkout/i
            })
        );

        expect(
            props.onCheckout
        ).toHaveBeenCalledTimes(1);

    });

    test("Closes shopping cart", async () => {

        const user = userEvent.setup();

        const props = createProps();

        render(<Cart {...props} />);

        await user.click(
            screen.getByRole("button", {
                name: "Close cart"
            })
        );

        expect(
            props.onClose
        ).toHaveBeenCalledTimes(1);

    });

});
