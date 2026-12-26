
import { defineConfig } from "vitest/config";

import react from "@vitejs/plugin-react";

export default defineConfig({

    plugins: [

        react()

    ],

    test: {

        environment: "jsdom",

        globals: false,

        setupFiles: [

            "./src/tests/setup.ts"

        ],

        include: [

            "src/**/*.test.ts",

            "src/**/*.test.tsx"

        ],

        clearMocks: true,

        restoreMocks: true,

        coverage: {

            provider: "v8",

            reporter: [

                "text",

                "html",

                "lcov"

            ],

            reportsDirectory: "./coverage",

            include: [

                "src/**/*.{ts,tsx}"

            ],

            exclude: [

                "src/tests/**",

                "src/**/*.test.{ts,tsx}",

                "src/**/*.d.ts",

                "src/types/**",

                "src/main.tsx"

            ],

            thresholds: {

                statements: 80,

                branches: 70,

                functions: 80,

                lines: 80

            }

        }

    }

});
