
export function notFoundHandler(req, res) {

    res.status(404).json({
        success: false,
        message: "Requested endpoint not found"
    });
}

export function errorHandler(error, req, res, next) {

    if (res.headersSent) {
        return next(error);
    }

    const requestedStatus = error.statusCode || error.status;

    const statusCode =
        Number.isInteger(requestedStatus) &&
        requestedStatus >= 400 &&
        requestedStatus <= 599
            ? requestedStatus
            : 500;

    if (statusCode >= 500) {
        console.error("Application error:", error.message);
    }

    res.status(statusCode).json({
        success: false,
        message: statusCode >= 500
            ? "Internal server error"
            : error.message
    });
}
