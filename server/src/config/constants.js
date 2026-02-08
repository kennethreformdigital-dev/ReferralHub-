// User roles
const ROLES = {
    CANDIDATE: 'candidate',
    REFEREE: 'referee'
};

// User tiers
const TIERS = {
    FREE: 'free',
    PAID: 'paid'
};

// Tier limits
const TIER_LIMITS = {
    [TIERS.FREE]: {
        referralRequestsPerMonth: 5,
        jobPostsPerMonth: 3,
        profileViews: 10
    },
    [TIERS.PAID]: {
        referralRequestsPerMonth: -1, // unlimited
        jobPostsPerMonth: -1,
        profileViews: -1
    }
};

// Referral statuses
const REFERRAL_STATUS = {
    PENDING: 'pending',
    ACCEPTED: 'accepted',
    REJECTED: 'rejected',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled'
};

// Notification types
const NOTIFICATION_TYPES = {
    REFERRAL_REQUEST: 'referral_request',
    REFERRAL_ACCEPTED: 'referral_accepted',
    REFERRAL_REJECTED: 'referral_rejected',
    REFERRAL_COMPLETED: 'referral_completed',
    NEW_JOB_MATCH: 'new_job_match',
    PROFILE_VIEW: 'profile_view'
};

module.exports = {
    ROLES,
    TIERS,
    TIER_LIMITS,
    REFERRAL_STATUS,
    NOTIFICATION_TYPES
};
