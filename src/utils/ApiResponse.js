const ApiResponse = (statusCode, message, data = null) => {
    return {
        success: statusCode < 400,
        statusCode,
        message,
        data,
    };
};

export default ApiResponse;