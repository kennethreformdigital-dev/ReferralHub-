const { supabaseAdmin } = require('../config/supabase');
const { TIER_LIMITS, TIERS } = require('../config/constants');

/**
 * Check tier limits for specific actions
 */
const checkTierLimit = (actionType) => {
    return async (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({
                    error: 'Unauthorized',
                    message: 'Authentication required'
                });
            }

            const userTier = req.user.tier || TIERS.FREE;
            const limits = TIER_LIMITS[userTier];

            // Paid users have unlimited access
            if (userTier === TIERS.PAID) {
                return next();
            }

            const limit = limits[actionType];

            // If no limit defined or unlimited (-1), allow
            if (limit === undefined || limit === -1) {
                return next();
            }

            // Check usage for current month
            const startOfMonth = new Date();
            startOfMonth.setDate(1);
            startOfMonth.setHours(0, 0, 0, 0);

            let count = 0;

            if (actionType === 'referralRequestsPerMonth') {
                const { count: referralCount } = await supabaseAdmin
                    .from('referrals')
                    .select('*', { count: 'exact', head: true })
                    .eq('candidate_id', req.user.id)
                    .gte('created_at', startOfMonth.toISOString());

                count = referralCount || 0;
            } else if (actionType === 'jobPostsPerMonth') {
                const { count: jobCount } = await supabaseAdmin
                    .from('jobs')
                    .select('*', { count: 'exact', head: true })
                    .eq('referee_id', req.user.id)
                    .gte('created_at', startOfMonth.toISOString());

                count = jobCount || 0;
            }

            if (count >= limit) {
                return res.status(429).json({
                    error: 'Tier Limit Exceeded',
                    message: `You have reached your monthly limit of ${limit} ${actionType.replace(/([A-Z])/g, ' $1').toLowerCase()}. Upgrade to paid tier for unlimited access.`,
                    limit,
                    used: count,
                    tier: userTier
                });
            }

            // Attach usage info to request
            req.tierUsage = { actionType, limit, used: count };
            next();
        } catch (error) {
            next(error);
        }
    };
};

/**
 * Check referral request limits
 */
const checkReferralLimit = checkTierLimit('referralRequestsPerMonth');

/**
 * Check job posting limits
 */
const checkJobPostLimit = checkTierLimit('jobPostsPerMonth');

module.exports = {
    checkTierLimit,
    checkReferralLimit,
    checkJobPostLimit
};
