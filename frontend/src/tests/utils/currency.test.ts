
import {
    describe,
    test,
    expect
} from "vitest";

import { formatCurrency } from "../../utils/currency";

describe("Currency formatting utility", () => {

    test("Formats a numeric amount", () => {

        expect(
            formatCurrency(2500)
        ).toMatch(/^BDT\s+2,500\.00$/);

    });

    test("Formats a string amount", () => {

        expect(
            formatCurrency("1800.00")
        ).toMatch(/^BDT\s+1,800\.00$/);

    });

    test("Formats zero amount", () => {

        expect(
            formatCurrency(0)
        ).toMatch(/^BDT\s+0\.00$/);

    });

    test("Formats decimal amount", () => {

        expect(
            formatCurrency(125.5)
        ).toMatch(/^BDT\s+125\.50$/);

    });

    test("Rounds amount to two decimal places", () => {

        expect(
            formatCurrency(125.567)
        ).toMatch(/^BDT\s+125\.57$/);

    });

    test("Formats the complete shopping cart total", () => {

        expect(
            formatCurrency(6800)
        ).toMatch(/^BDT\s+6,800\.00$/);

    });

    test("Formats a small fractional amount", () => {

        expect(
            formatCurrency(0.30)
        ).toMatch(/^BDT\s+0\.30$/);

    });

});
