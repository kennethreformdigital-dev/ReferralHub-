const { supabaseAdmin } = require('../config/supabase');
const { ROLES } = require('../config/constants');

/**
 * Get user by ID with profile
 */
const getUserWithProfile = async (userId) => {
    const { data: user, error } = await supabaseAdmin
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

    if (error) throw error;

    // Get role-specific profile
    let profile = null;
    if (user.role === ROLES.CANDIDATE) {
        const { data } = await supabaseAdmin
            .from('profiles')
            .select('*')
            .eq('user_id', userId)
            .single();
        profile = data;
    } else if (user.role === ROLES.REFEREE) {
        const { data } = await supabaseAdmin
            .from('referee_profiles')
            .select('*')
            .eq('user_id', userId)
            .single();
        profile = data;
    }

    delete user.password_hash;
    return { ...user, profile };
};

/**
 * Update user basic info
 */
const updateUser = async (userId, updates) => {
    const allowedFields = ['name', 'avatar'];
    const filteredUpdates = Object.keys(updates)
        .filter(key => allowedFields.includes(key))
        .reduce((obj, key) => {
            obj[key] = updates[key];
            return obj;
        }, {});

    filteredUpdates.updated_at = new Date().toISOString();

    const { data: user, error } = await supabaseAdmin
        .from('users')
        .update(filteredUpdates)
        .eq('id', userId)
        .select()
        .single();

    if (error) throw error;

    delete user.password_hash;
    return user;
};

/**
 * Update user role
 */
const updateUserRole = async (userId, role) => {
    if (!Object.values(ROLES).includes(role)) {
        const error = new Error('Invalid role');
        error.statusCode = 400;
        throw error;
    }

    const { data: user, error } = await supabaseAdmin
        .from('users')
        .update({
            role,
            updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select()
        .single();

    if (error) throw error;

    // Create profile for new role if doesn't exist
    if (role === ROLES.CANDIDATE) {
        const { data: existingProfile } = await supabaseAdmin
            .from('profiles')
            .select('id')
            .eq('user_id', userId)
            .single();

        if (!existingProfile) {
            await supabaseAdmin.from('profiles').insert({
                user_id: userId,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            });
        }
    } else if (role === ROLES.REFEREE) {
        const { data: existingProfile } = await supabaseAdmin
            .from('referee_profiles')
            .select('id')
            .eq('user_id', userId)
            .single();

        if (!existingProfile) {
            await supabaseAdmin.from('referee_profiles').insert({
                user_id: userId,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            });
        }
    }

    delete user.password_hash;
    return user;
};

/**
 * Update candidate profile
 */
const updateCandidateProfile = async (userId, updates) => {
    const allowedFields = [
        'visa_status', 'desired_roles', 'desired_locations',
        'experience_years', 'skills', 'resume_url', 'linkedin_url',
        'github_url', 'portfolio_url', 'bio', 'availability'
    ];

    const filteredUpdates = Object.keys(updates)
        .filter(key => allowedFields.includes(key))
        .reduce((obj, key) => {
            obj[key] = updates[key];
            return obj;
        }, {});

    filteredUpdates.updated_at = new Date().toISOString();

    const { data: profile, error } = await supabaseAdmin
        .from('profiles')
        .update(filteredUpdates)
        .eq('user_id', userId)
        .select()
        .single();

    if (error) throw error;
    return profile;
};

/**
 * Update referee profile
 */
const updateRefereeProfile = async (userId, updates) => {
    const allowedFields = [
        'company', 'position', 'department', 'years_at_company',
        'eligible_roles', 'referral_fee', 'bio', 'linkedin_url',
        'max_referrals_per_month', 'is_accepting_requests'
    ];

    const filteredUpdates = Object.keys(updates)
        .filter(key => allowedFields.includes(key))
        .reduce((obj, key) => {
            obj[key] = updates[key];
            return obj;
        }, {});

    filteredUpdates.updated_at = new Date().toISOString();

    const { data: profile, error } = await supabaseAdmin
        .from('referee_profiles')
        .update(filteredUpdates)
        .eq('user_id', userId)
        .select()
        .single();

    if (error) throw error;
    return profile;
};

/**
 * Get public referee profiles (for candidates to browse)
 */
const getPublicRefereeProfiles = async (filters = {}) => {
    let query = supabaseAdmin
        .from('referee_profiles')
        .select(`
      *,
      users!inner(id, name, avatar)
    `)
        .eq('is_accepting_requests', true);

    if (filters.company) {
        query = query.ilike('company', `%${filters.company}%`);
    }

    if (filters.limit) {
        query = query.limit(filters.limit);
    }

    if (filters.offset) {
        query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
};

module.exports = {
    getUserWithProfile,
    updateUser,
    updateUserRole,
    updateCandidateProfile,
    updateRefereeProfile,
    getPublicRefereeProfiles
};
