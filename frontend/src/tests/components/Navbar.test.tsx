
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

import Navbar from "../../components/Navbar";

describe("Navbar component", () => {

    test("Displays ShopNest brand", () => {

        render(
            <Navbar
                totalItems={0}
                onCartClick={vi.fn()}
            />
        );

        expect(
            screen.getByText("ShopNest")
        ).toBeInTheDocument();

    });

    test("Displays shopping cart quantity", () => {

        render(
            <Navbar
                totalItems={3}
                onCartClick={vi.fn()}
            />
        );

        expect(
            screen.getByText("3")
        ).toBeInTheDocument();

    });

    test("Calls cart handler when clicked", async () => {

        const user = userEvent.setup();

        const onCartClick = vi.fn();

        render(
            <Navbar
                totalItems={2}
                onCartClick={onCartClick}
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: /shopping cart/i
            })
        );

        expect(
            onCartClick
        ).toHaveBeenCalledTimes(1);

    });

});
