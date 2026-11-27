import ApiError from '../utils/ApiError.js';

const tenantMiddleware = (req, res, next) => {
    const tenantId = req.headers['x-tenant-id'];

    if (!tenantId || typeof tenantId !== 'string' || !tenantId.trim()) {
        return next(ApiError(401, 'Tenant ID is required'));
    }

    req.tenantId = tenantId.trim();

    next();
};

export default tenantMiddleware;