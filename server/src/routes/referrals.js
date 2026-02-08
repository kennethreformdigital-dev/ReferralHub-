const express = require('express');
const router = express.Router();
const referralService = require('../services/referralService');
const { authenticate, requireCandidate, requireReferee } = require('../middleware/auth');
const { checkReferralLimit } = require('../middleware/tierLimit');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/referrals
 * List referrals for current user
 */
router.get('/', authenticate, asyncHandler(async (req, res) => {
    const { status, limit, offset } = req.query;

    // Determine role for filtering
    const role = req.query.role || req.user.role;

    const referrals = await referralService.listReferrals(req.user.id, role, {
        status,
        limit: parseInt(limit) || 20,
        offset: parseInt(offset) || 0
    });

    res.json({ referrals });
}));

/**
 * GET /api/referrals/:id
 * Get referral details
 */
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
    const referral = await referralService.getReferralById(req.params.id);

    if (!referral) {
        return res.status(404).json({
            error: 'Not Found',
            message: 'Referral not found'
        });
    }

    // Check authorization
    if (referral.candidate_id !== req.user.id && referral.referee_id !== req.user.id) {
        return res.status(403).json({
            error: 'Forbidden',
            message: 'You do not have access to this referral'
        });
    }

    res.json({ referral });
}));

/**
 * POST /api/referrals
 * Create a referral request (candidate only)
 */
router.post('/', authenticate, requireCandidate, checkReferralLimit, asyncHandler(async (req, res) => {
    const { job_id, message } = req.body;

    if (!job_id) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'Job ID is required'
        });
    }

    const referral = await referralService.createReferral(req.user.id, { job_id, message });

    res.status(201).json({
        message: 'Referral request submitted successfully',
        referral,
        tierUsage: req.tierUsage
    });
}));

/**
 * PUT /api/referrals/:id/accept
 * Accept a referral request (referee only)
 */
router.put('/:id/accept', authenticate, requireReferee, asyncHandler(async (req, res) => {
    const { response } = req.body;
    const referral = await referralService.acceptReferral(req.params.id, req.user.id, response);

    res.json({
        message: 'Referral accepted successfully',
        referral
    });
}));

/**
 * PUT /api/referrals/:id/reject
 * Reject a referral request (referee only)
 */
router.put('/:id/reject', authenticate, requireReferee, asyncHandler(async (req, res) => {
    const { reason } = req.body;
    const referral = await referralService.rejectReferral(req.params.id, req.user.id, reason);

    res.json({
        message: 'Referral rejected',
        referral
    });
}));

/**
 * PUT /api/referrals/:id/cancel
 * Cancel a referral request (candidate only)
 */
router.put('/:id/cancel', authenticate, requireCandidate, asyncHandler(async (req, res) => {
    const referral = await referralService.cancelReferral(req.params.id, req.user.id);

    res.json({
        message: 'Referral cancelled',
        referral
    });
}));

module.exports = router;
