const errorMiddleware = (error, req, res, next) => {
    const statusCode = error.statusCode || 500;

    console.error({
        message: error.message,
        method: req.method,
        path: req.originalUrl,
        statusCode,
    });

    res.status(statusCode).json({
        success: false,
        statusCode,
        message: statusCode === 500
            ? 'Internal Server Error'
            : error.message || 'Something went wrong',
    });
};

export default errorMiddleware;