const jwt = require('jsonwebtoken');
const { supabaseAdmin } = require('../config/supabase');
const { ROLES } = require('../config/constants');

/**
 * Verify JWT token and attach user to request
 */
const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                error: 'Unauthorized',
                message: 'No token provided'
            });
        }

        const token = authHeader.split(' ')[1];

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Fetch user from database
            const { data: user, error } = await supabaseAdmin
                .from('users')
                .select('*')
                .eq('id', decoded.userId)
                .single();

            if (error || !user) {
                return res.status(401).json({
                    error: 'Unauthorized',
                    message: 'User not found'
                });
            }

            req.user = user;
            next();
        } catch (jwtError) {
            return res.status(401).json({
                error: 'Unauthorized',
                message: 'Invalid or expired token'
            });
        }
    } catch (error) {
        next(error);
    }
};

/**
 * Optional authentication - doesn't fail if no token
 */
const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next();
        }

        const token = authHeader.split(' ')[1];

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            const { data: user } = await supabaseAdmin
                .from('users')
                .select('*')
                .eq('id', decoded.userId)
                .single();

            if (user) {
                req.user = user;
            }
        } catch (jwtError) {
            // Token invalid, but continue without user
        }

        next();
    } catch (error) {
        next(error);
    }
};

/**
 * Require specific role(s)
 */
const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                error: 'Unauthorized',
                message: 'Authentication required'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                error: 'Forbidden',
                message: `This action requires one of these roles: ${roles.join(', ')}`
            });
        }

        next();
    };
};

/**
 * Require candidate role
 */
const requireCandidate = requireRole(ROLES.CANDIDATE);

/**
 * Require referee role
 */
const requireReferee = requireRole(ROLES.REFEREE);

module.exports = {
    authenticate,
    optionalAuth,
    requireRole,
    requireCandidate,
    requireReferee
};
