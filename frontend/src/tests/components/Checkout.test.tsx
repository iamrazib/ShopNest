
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
    waitFor,
    act
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import Checkout from "../../components/Checkout";

import { placeOrder } from "../../services/api";

import { mockProducts } from "../fixtures/products";

vi.mock("../../services/api", () => ({

    placeOrder: vi.fn()

}));

const mockedPlaceOrder = vi.mocked(placeOrder);

describe("Checkout component", () => {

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

    const successfulResponse: Awaited<
        ReturnType<typeof placeOrder>
    > = {

        success: true,

        message: "Order placed successfully",

        data: {

            id: 101,

            total_amount: "6800.00",

            status: "pending",

            created_at: "2026-12-26T08:00:00.000Z",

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

        }

    };

    function createProps() {

        return {

            items,

            totalAmount: 6800,

            onClose: vi.fn(),

            onSuccess: vi.fn()

        };

    }

    async function fillValidForm(
        user: ReturnType<typeof userEvent.setup>
    ) {

        await user.type(
            screen.getByLabelText(/full name/i),
            "Razibul Islam"
        );

        await user.type(
            screen.getByLabelText(/email address/i),
            "razibul@example.com"
        );

    }

    beforeEach(() => {

        mockedPlaceOrder.mockReset();

    });

    test("Displays checkout form", () => {

        render(<Checkout {...createProps()} />);

        expect(
            screen.getByLabelText(/full name/i)
        ).toBeInTheDocument();

        expect(
            screen.getByLabelText(/email address/i)
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", {
                name: /^place order$/i
            })
        ).toBeInTheDocument();

    });

    test("Displays correct order total", () => {

        render(<Checkout {...createProps()} />);

        expect(
            screen.getAllByText(/^BDT\s+6,800\.00$/).length
        ).toBeGreaterThan(0);

    });

    test("Prevents submission of empty form", async () => {

        const user = userEvent.setup();

        render(<Checkout {...createProps()} />);

        await user.click(
            screen.getByRole("button", {
                name: /^place order$/i
            })
        );

        expect(
            mockedPlaceOrder
        ).not.toHaveBeenCalled();

    });

    test("Rejects invalid email address", async () => {

        const user = userEvent.setup();

        render(<Checkout {...createProps()} />);

        await user.type(
            screen.getByLabelText(/full name/i),
            "Razibul Islam"
        );

        await user.type(
            screen.getByLabelText(/email address/i),
            "invalid-email"
        );

        await user.click(
            screen.getByRole("button", {
                name: /^place order$/i
            })
        );

        expect(
            screen.getByLabelText(/email address/i)
        ).toBeInvalid();

        expect(
            mockedPlaceOrder
        ).not.toHaveBeenCalled();

    });

    test("Rejects whitespace-only customer name", async () => {

        const user = userEvent.setup();

        render(<Checkout {...createProps()} />);

        await user.type(
            screen.getByLabelText(/full name/i),
            "   "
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
            mockedPlaceOrder
        ).not.toHaveBeenCalled();

    });

    test("Submits correct order payload", async () => {

        const user = userEvent.setup();

        mockedPlaceOrder.mockResolvedValue(
            successfulResponse
        );

        render(<Checkout {...createProps()} />);

        await fillValidForm(user);

        await user.click(
            screen.getByRole("button", {
                name: /^place order$/i
            })
        );

        await waitFor(() => {

            expect(
                mockedPlaceOrder
            ).toHaveBeenCalledWith({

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

            });

        });

    });

    test("Calls success handler after order placement", async () => {

        const user = userEvent.setup();

        const props = createProps();

        mockedPlaceOrder.mockResolvedValue(
            successfulResponse
        );

        render(<Checkout {...props} />);

        await fillValidForm(user);

        await user.click(
            screen.getByRole("button", {
                name: /^place order$/i
            })
        );

        await waitFor(() => {

            expect(
                props.onSuccess
            ).toHaveBeenCalledWith(
                successfulResponse.data
            );

        });

    });

    test("Displays API error message", async () => {

        const user = userEvent.setup();

        const props = createProps();

        mockedPlaceOrder.mockRejectedValue(
            new Error("Insufficient stock")
        );

        render(<Checkout {...props} />);

        await fillValidForm(user);

        await user.click(
            screen.getByRole("button", {
                name: /^place order$/i
            })
        );

        expect(
            await screen.findByRole("alert")
        ).toHaveTextContent("Insufficient stock");

        expect(
            props.onSuccess
        ).not.toHaveBeenCalled();

        expect(
            screen.getByRole("button", {
                name: /^place order$/i
            })
        ).toBeEnabled();

    });

    test("Handles unexpected API rejection", async () => {

        const user = userEvent.setup();

        const props = createProps();

        mockedPlaceOrder.mockRejectedValue(
            "Unexpected failure"
        );

        render(<Checkout {...props} />);

        await fillValidForm(user);

        await user.click(
            screen.getByRole("button", {
                name: /^place order$/i
            })
        );

        expect(
            await screen.findByRole("alert")
        ).not.toBeEmptyDOMElement();

        expect(
            props.onSuccess
        ).not.toHaveBeenCalled();

    });

    test("Disables submit button while processing", async () => {

        const user = userEvent.setup();

        let resolveOrder!: (
            value: typeof successfulResponse
        ) => void;

        mockedPlaceOrder.mockReturnValue(

            new Promise<typeof successfulResponse>(
                (resolve) => {

                    resolveOrder = resolve;

                }
            )

        );

        render(<Checkout {...createProps()} />);

        await fillValidForm(user);

        await user.click(
            screen.getByRole("button", {
                name: /^place order$/i
            })
        );

        expect(
            screen.getByRole("button", {
                name: /processing order/i
            })
        ).toBeDisabled();

        await act(async () => {

            resolveOrder(successfulResponse);

        });

    });

    test("Prevents duplicate order submission", async () => {

        const user = userEvent.setup();

        let resolveOrder!: (
            value: typeof successfulResponse
        ) => void;

        mockedPlaceOrder.mockReturnValue(

            new Promise<typeof successfulResponse>(
                (resolve) => {

                    resolveOrder = resolve;

                }
            )

        );

        render(<Checkout {...createProps()} />);

        await fillValidForm(user);

        await user.click(
            screen.getByRole("button", {
                name: /^place order$/i
            })
        );

        await user.click(
            screen.getByRole("button", {
                name: /processing order/i
            })
        );

        expect(
            mockedPlaceOrder
        ).toHaveBeenCalledTimes(1);

        await act(async () => {

            resolveOrder(successfulResponse);

        });

    });

    test("Closes checkout form", async () => {

        const user = userEvent.setup();

        const props = createProps();

        render(<Checkout {...props} />);

        await user.click(
            screen.getByRole("button", {
                name: /close checkout/i
            })
        );

        expect(
            props.onClose
        ).toHaveBeenCalledTimes(1);

    });

});
