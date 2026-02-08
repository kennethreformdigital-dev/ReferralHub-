/**
 * Global error handler middleware
 */
const errorHandler = (err, req, res, next) => {
    console.error('Error:', err);

    // Default error response
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal Server Error';
    let error = err.error || 'Error';

    // Handle specific error types
    if (err.name === 'ValidationError') {
        statusCode = 400;
        error = 'Validation Error';
    } else if (err.name === 'UnauthorizedError') {
        statusCode = 401;
        error = 'Unauthorized';
    } else if (err.code === 'PGRST116') {
        // Supabase "no rows returned" error
        statusCode = 404;
        error = 'Not Found';
        message = 'Resource not found';
    } else if (err.code === '23505') {
        // PostgreSQL unique violation
        statusCode = 409;
        error = 'Conflict';
        message = 'Resource already exists';
    } else if (err.code === '23503') {
        // PostgreSQL foreign key violation
        statusCode = 400;
        error = 'Bad Request';
        message = 'Invalid reference to related resource';
    }

    // Don't expose internal error details in production
    if (process.env.NODE_ENV === 'production' && statusCode === 500) {
        message = 'Internal Server Error';
    }

    res.status(statusCode).json({
        error,
        message,
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
    });
};

/**
 * Async handler wrapper to catch errors
 */
const asyncHandler = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};

/**
 * Create custom error with status code
 */
class AppError extends Error {
    constructor(message, statusCode = 500, error = 'Error') {
        super(message);
        this.statusCode = statusCode;
        this.error = error;
        Error.captureStackTrace(this, this.constructor);
    }
}

module.exports = {
    errorHandler,
    asyncHandler,
    AppError
};
