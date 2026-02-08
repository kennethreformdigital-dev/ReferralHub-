const { supabaseAdmin } = require('../config/supabase');
const { REFERRAL_STATUS } = require('../config/constants');
const notificationService = require('./notificationService');

/**
 * Create a referral request
 */
const createReferral = async (candidateId, referralData) => {
    // Verify job exists and is active
    const { data: job } = await supabaseAdmin
        .from('jobs')
        .select('*, users!referee_id(id, name)')
        .eq('id', referralData.job_id)
        .eq('is_active', true)
        .single();

    if (!job) {
        const error = new Error('Job not found or inactive');
        error.statusCode = 404;
        throw error;
    }

    // Check if referral already exists
    const { data: existingReferral } = await supabaseAdmin
        .from('referrals')
        .select('id')
        .eq('candidate_id', candidateId)
        .eq('job_id', referralData.job_id)
        .single();

    if (existingReferral) {
        const error = new Error('You have already requested a referral for this job');
        error.statusCode = 409;
        throw error;
    }

    // Create referral
    const { data: referral, error } = await supabaseAdmin
        .from('referrals')
        .insert({
            candidate_id: candidateId,
            referee_id: job.referee_id,
            job_id: referralData.job_id,
            message: referralData.message,
            status: REFERRAL_STATUS.PENDING,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        })
        .select()
        .single();

    if (error) throw error;

    // Send notification to referee
    await notificationService.createNotification({
        user_id: job.referee_id,
        type: 'referral_request',
        title: 'New Referral Request',
        message: `You have a new referral request for ${job.title}`,
        data: { referral_id: referral.id, job_id: job.id }
    });

    return referral;
};

/**
 * Get referral by ID
 */
const getReferralById = async (referralId) => {
    const { data: referral, error } = await supabaseAdmin
        .from('referrals')
        .select(`
      *,
      jobs(*),
      candidate:users!candidate_id(id, name, email, avatar),
      referee:users!referee_id(id, name, email, avatar)
    `)
        .eq('id', referralId)
        .single();

    if (error) throw error;
    return referral;
};

/**
 * List referrals for a user (as candidate or referee)
 */
const listReferrals = async (userId, role, filters = {}) => {
    let query = supabaseAdmin
        .from('referrals')
        .select(`
      *,
      jobs(id, title, company, location),
      candidate:users!candidate_id(id, name, avatar),
      referee:users!referee_id(id, name, avatar)
    `)
        .order('created_at', { ascending: false });

    // Filter by role
    if (role === 'candidate') {
        query = query.eq('candidate_id', userId);
    } else if (role === 'referee') {
        query = query.eq('referee_id', userId);
    }

    // Status filter
    if (filters.status) {
        query = query.eq('status', filters.status);
    }

    // Pagination
    const limit = filters.limit || 20;
    const offset = filters.offset || 0;
    query = query.range(offset, offset + limit - 1);

    const { data, error } = await query;
    if (error) throw error;
    return data;
};

/**
 * Accept a referral request (referee only)
 */
const acceptReferral = async (referralId, refereeId, response) => {
    // Verify ownership
    const { data: referral } = await supabaseAdmin
        .from('referrals')
        .select('*, jobs(title)')
        .eq('id', referralId)
        .eq('referee_id', refereeId)
        .single();

    if (!referral) {
        const error = new Error('Referral not found');
        error.statusCode = 404;
        throw error;
    }

    if (referral.status !== REFERRAL_STATUS.PENDING) {
        const error = new Error('This referral has already been processed');
        error.statusCode = 400;
        throw error;
    }

    // Update status
    const { data: updated, error } = await supabaseAdmin
        .from('referrals')
        .update({
            status: REFERRAL_STATUS.ACCEPTED,
            referee_response: response,
            responded_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        })
        .eq('id', referralId)
        .select()
        .single();

    if (error) throw error;

    // Notify candidate
    await notificationService.createNotification({
        user_id: referral.candidate_id,
        type: 'referral_accepted',
        title: 'Referral Accepted!',
        message: `Your referral request for ${referral.jobs.title} has been accepted`,
        data: { referral_id: referralId }
    });

    return updated;
};

/**
 * Reject a referral request (referee only)
 */
const rejectReferral = async (referralId, refereeId, reason) => {
    // Verify ownership
    const { data: referral } = await supabaseAdmin
        .from('referrals')
        .select('*, jobs(title)')
        .eq('id', referralId)
        .eq('referee_id', refereeId)
        .single();

    if (!referral) {
        const error = new Error('Referral not found');
        error.statusCode = 404;
        throw error;
    }

    if (referral.status !== REFERRAL_STATUS.PENDING) {
        const error = new Error('This referral has already been processed');
        error.statusCode = 400;
        throw error;
    }

    // Update status
    const { data: updated, error } = await supabaseAdmin
        .from('referrals')
        .update({
            status: REFERRAL_STATUS.REJECTED,
            rejection_reason: reason,
            responded_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        })
        .eq('id', referralId)
        .select()
        .single();

    if (error) throw error;

    // Notify candidate
    await notificationService.createNotification({
        user_id: referral.candidate_id,
        type: 'referral_rejected',
        title: 'Referral Update',
        message: `Your referral request for ${referral.jobs.title} was not approved`,
        data: { referral_id: referralId }
    });

    return updated;
};

/**
 * Cancel a referral request (candidate only)
 */
const cancelReferral = async (referralId, candidateId) => {
    const { data: referral } = await supabaseAdmin
        .from('referrals')
        .select('*')
        .eq('id', referralId)
        .eq('candidate_id', candidateId)
        .single();

    if (!referral) {
        const error = new Error('Referral not found');
        error.statusCode = 404;
        throw error;
    }

    if (referral.status !== REFERRAL_STATUS.PENDING) {
        const error = new Error('Only pending referrals can be cancelled');
        error.statusCode = 400;
        throw error;
    }

    const { data: updated, error } = await supabaseAdmin
        .from('referrals')
        .update({
            status: REFERRAL_STATUS.CANCELLED,
            updated_at: new Date().toISOString()
        })
        .eq('id', referralId)
        .select()
        .single();

    if (error) throw error;
    return updated;
};

module.exports = {
    createReferral,
    getReferralById,
    listReferrals,
    acceptReferral,
    rejectReferral,
    cancelReferral
};
