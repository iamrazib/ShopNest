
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

import ProductFilter from "../../components/ProductFilter";

describe("ProductFilter component", () => {

    const categories = [
        "All",
        "Electronics",
        "Accessories"
    ];

    test("Displays available categories", () => {

        render(
            <ProductFilter
                categories={categories}
                selectedCategory="All"
                search=""
                onCategoryChange={vi.fn()}
                onSearchChange={vi.fn()}
            />
        );

        for (const category of categories) {

            expect(
                screen.getByRole("button", {
                    name: category
                })
            ).toBeInTheDocument();

        }

    });

    test("Highlights selected category", () => {

        render(
            <ProductFilter
                categories={categories}
                selectedCategory="Electronics"
                search=""
                onCategoryChange={vi.fn()}
                onSearchChange={vi.fn()}
            />
        );

        expect(
            screen.getByRole("button", {
                name: "Electronics"
            })
        ).toHaveAttribute("aria-pressed", "true");

        expect(
            screen.getByRole("button", {
                name: "All"
            })
        ).toHaveAttribute("aria-pressed", "false");

    });

    test("Calls category change handler", async () => {

        const user = userEvent.setup();

        const onCategoryChange = vi.fn();

        render(
            <ProductFilter
                categories={categories}
                selectedCategory="All"
                search=""
                onCategoryChange={onCategoryChange}
                onSearchChange={vi.fn()}
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: "Accessories"
            })
        );

        expect(
            onCategoryChange
        ).toHaveBeenCalledWith("Accessories");

    });

    test("Calls search change handler", async () => {

        const user = userEvent.setup();

        const onSearchChange = vi.fn();

        render(
            <ProductFilter
                categories={categories}
                selectedCategory="All"
                search=""
                onCategoryChange={vi.fn()}
                onSearchChange={onSearchChange}
            />
        );

        await user.type(
            screen.getByRole("searchbox"),
            "W"
        );

        expect(
            onSearchChange
        ).toHaveBeenCalledWith("W");

    });

});
