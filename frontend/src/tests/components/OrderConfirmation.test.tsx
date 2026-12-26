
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

import OrderConfirmation from "../../components/OrderConfirmation";

import type { Order } from "../../types";

//import { formatCurrency } from "../../utils/currency";

describe("OrderConfirmation component", () => {

    const order: Order = {

        id: 101,

        total_amount: "6800.00",

        status: "pending",

        created_at: "2026-12-24T10:00:00.000Z",

        items: [
            {
                productId: 1,
                quantity: 2,
                unitPrice: "2500.00"
            },
            {
                productId: 3,
                quantity: 1,
                unitPrice: "1800.00"
            }
        ]

    };

    test("Displays successful order message", () => {

        render(
            <OrderConfirmation
                order={order}
                onClose={vi.fn()}
            />
        );

        expect(
            screen.getByText(
                "Order placed successfully!"
            )
        ).toBeInTheDocument();

    });

    test("Displays correct order details", () => {

        render(
            <OrderConfirmation
                order={order}
                onClose={vi.fn()}
            />
        );

        expect(
            screen.getByText("#101")
        ).toBeInTheDocument();

        expect(
            screen.getByText("pending")
        ).toBeInTheDocument();

        expect(
            screen.getByText(/BDT\s+6,800\.00/)
        ).toBeInTheDocument();

    });

    test("Returns customer to shopping", async () => {

        const user = userEvent.setup();

        const onClose = vi.fn();

        render(
            <OrderConfirmation
                order={order}
                onClose={onClose}
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: /continue shopping/i
            })
        );

        expect(
            onClose
        ).toHaveBeenCalledTimes(1);

    });

});
