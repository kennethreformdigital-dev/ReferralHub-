const express = require('express');
const router = express.Router();
const authService = require('../services/authService');
const { authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * POST /api/auth/register
 * Register a new user with email/password
 */
router.post('/register', asyncHandler(async (req, res) => {
    const { email, password, name, role } = req.body;

    // Validation
    if (!email || !password || !name) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'Email, password, and name are required'
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'Password must be at least 8 characters'
        });
    }

    const result = await authService.register({ email, password, name, role });

    res.status(201).json({
        message: 'Registration successful',
        user: result.user,
        token: result.token
    });
}));

/**
 * POST /api/auth/login
 * Login with email/password
 */
router.post('/login', asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'Email and password are required'
        });
    }

    const result = await authService.login({ email, password });

    res.json({
        message: 'Login successful',
        user: result.user,
        token: result.token
    });
}));

/**
 * POST /api/auth/google
 * Login/Register with Google OAuth
 */
router.post('/google', asyncHandler(async (req, res) => {
    const { googleId, email, name, avatar } = req.body;

    if (!googleId || !email) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'Google ID and email are required'
        });
    }

    const result = await authService.googleAuth({ googleId, email, name, avatar });

    res.json({
        message: 'Google authentication successful',
        user: result.user,
        token: result.token
    });
}));

/**
 * GET /api/auth/me
 * Get current authenticated user
 */
router.get('/me', authenticate, asyncHandler(async (req, res) => {
    const user = await authService.getUserById(req.user.id);
    res.json({ user });
}));

/**
 * POST /api/auth/logout
 * Logout (client-side token removal)
 */
router.post('/logout', (req, res) => {
    // JWT tokens are stateless, logout is handled client-side
    // This endpoint exists for API consistency
    res.json({ message: 'Logout successful' });
});

module.exports = router;
