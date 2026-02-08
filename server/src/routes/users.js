const express = require('express');
const router = express.Router();
const userService = require('../services/userService');
const { authenticate, requireCandidate, requireReferee } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/users/profile
 * Get current user's profile with role-specific data
 */
router.get('/profile', authenticate, asyncHandler(async (req, res) => {
    const userWithProfile = await userService.getUserWithProfile(req.user.id);
    res.json({ user: userWithProfile });
}));

/**
 * PUT /api/users/profile
 * Update user basic info (name, avatar)
 */
router.put('/profile', authenticate, asyncHandler(async (req, res) => {
    const { name, avatar } = req.body;
    const user = await userService.updateUser(req.user.id, { name, avatar });
    res.json({
        message: 'Profile updated successfully',
        user
    });
}));

/**
 * PUT /api/users/role
 * Update user role (candidate/referee)
 */
router.put('/role', authenticate, asyncHandler(async (req, res) => {
    const { role } = req.body;

    if (!role) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'Role is required'
        });
    }

    const user = await userService.updateUserRole(req.user.id, role);
    res.json({
        message: 'Role updated successfully',
        user
    });
}));

/**
 * PUT /api/users/candidate-profile
 * Update candidate profile
 */
router.put('/candidate-profile', authenticate, requireCandidate, asyncHandler(async (req, res) => {
    const profile = await userService.updateCandidateProfile(req.user.id, req.body);
    res.json({
        message: 'Candidate profile updated successfully',
        profile
    });
}));

/**
 * PUT /api/users/referee-profile
 * Update referee profile
 */
router.put('/referee-profile', authenticate, requireReferee, asyncHandler(async (req, res) => {
    const profile = await userService.updateRefereeProfile(req.user.id, req.body);
    res.json({
        message: 'Referee profile updated successfully',
        profile
    });
}));

/**
 * GET /api/users/referees
 * Get public referee profiles (for candidates to browse)
 */
router.get('/referees', asyncHandler(async (req, res) => {
    const { company, limit, offset } = req.query;
    const profiles = await userService.getPublicRefereeProfiles({
        company,
        limit: parseInt(limit) || 20,
        offset: parseInt(offset) || 0
    });
    res.json({ referees: profiles });
}));

module.exports = router;
