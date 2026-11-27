import ApiError from '../utils/ApiError.js';

const validate = (schema, property = 'body') => {
    return (req, res, next) => {
        const result = schema.safeParse(req[property]);

        if (!result.success) {
            return next(
                ApiError(
                    400,
                    result.error.issues
                        .map((issue) => issue.message)
                        .join(', ')
                )
            );
        }

        if (property === 'query') {
            res.locals.validatedQuery = result.data;
        } else {
            req[property] = result.data;
        }

        next();
    };
};

export default validate;