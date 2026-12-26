
import app from "./app.js";
import pool from "./config/database.js";

const PORT = Number(process.env.BACKEND_PORT || 3000);
const HOST = process.env.BACKEND_HOST || "127.0.0.1";

const server = app.listen(PORT, HOST, () => {

    console.log("--------------------------------");
    console.log("ShopNest Backend API");
    console.log(`Listening on ${HOST}:${PORT}`);
    console.log(
        `Version: ${process.env.APP_VERSION || "development"}`
    );
    console.log("--------------------------------");
});

let shuttingDown = false;

function shutdown(signal) {

    if (shuttingDown) return;
    shuttingDown = true;

    console.log(`${signal} received. Shutting down...`);

    const timeout = setTimeout(() => {
        process.exit(1);
    }, 10000);

    timeout.unref();

    server.close(async (error) => {

        try {
            await pool.end();
            clearTimeout(timeout);
            process.exit(error ? 1 : 0);

        } catch {
            process.exit(1);
        }
    });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
