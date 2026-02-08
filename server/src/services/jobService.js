const { supabaseAdmin } = require('../config/supabase');

/**
 * Create a new job posting
 */
const createJob = async (refereeId, jobData) => {
    const { data: job, error } = await supabaseAdmin
        .from('jobs')
        .insert({
            referee_id: refereeId,
            title: jobData.title,
            company: jobData.company,
            location: jobData.location,
            type: jobData.type, // full-time, contract, etc.
            salary_min: jobData.salary_min,
            salary_max: jobData.salary_max,
            description: jobData.description,
            requirements: jobData.requirements,
            benefits: jobData.benefits,
            visa_sponsorship: jobData.visa_sponsorship || false,
            remote_option: jobData.remote_option || false,
            application_deadline: jobData.application_deadline,
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        })
        .select()
        .single();

    if (error) throw error;
    return job;
};

/**
 * Get job by ID
 */
const getJobById = async (jobId) => {
    const { data: job, error } = await supabaseAdmin
        .from('jobs')
        .select(`
      *,
      users!referee_id(id, name, avatar),
      referee_profiles!inner(company, position)
    `)
        .eq('id', jobId)
        .single();

    if (error) throw error;
    return job;
};

/**
 * List jobs with filters
 */
const listJobs = async (filters = {}) => {
    let query = supabaseAdmin
        .from('jobs')
        .select(`
      *,
      users!referee_id(id, name, avatar)
    `)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

    // Apply filters
    if (filters.company) {
        query = query.ilike('company', `%${filters.company}%`);
    }

    if (filters.location) {
        query = query.ilike('location', `%${filters.location}%`);
    }

    if (filters.type) {
        query = query.eq('type', filters.type);
    }

    if (filters.visa_sponsorship !== undefined) {
        query = query.eq('visa_sponsorship', filters.visa_sponsorship);
    }

    if (filters.remote_option !== undefined) {
        query = query.eq('remote_option', filters.remote_option);
    }

    if (filters.salary_min) {
        query = query.gte('salary_max', filters.salary_min);
    }

    if (filters.salary_max) {
        query = query.lte('salary_min', filters.salary_max);
    }

    if (filters.search) {
        query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
    }

    // Pagination
    const limit = filters.limit || 20;
    const offset = filters.offset || 0;
    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;
    if (error) throw error;

    return { jobs: data, total: count };
};

/**
 * Get jobs posted by a referee
 */
const getJobsByReferee = async (refereeId) => {
    const { data, error } = await supabaseAdmin
        .from('jobs')
        .select('*')
        .eq('referee_id', refereeId)
        .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
};

/**
 * Update job
 */
const updateJob = async (jobId, refereeId, updates) => {
    const allowedFields = [
        'title', 'company', 'location', 'type', 'salary_min', 'salary_max',
        'description', 'requirements', 'benefits', 'visa_sponsorship',
        'remote_option', 'application_deadline', 'is_active'
    ];

    const filteredUpdates = Object.keys(updates)
        .filter(key => allowedFields.includes(key))
        .reduce((obj, key) => {
            obj[key] = updates[key];
            return obj;
        }, {});

    filteredUpdates.updated_at = new Date().toISOString();

    const { data: job, error } = await supabaseAdmin
        .from('jobs')
        .update(filteredUpdates)
        .eq('id', jobId)
        .eq('referee_id', refereeId) // Ensure only owner can update
        .select()
        .single();

    if (error) throw error;
    return job;
};

/**
 * Delete job (soft delete by setting is_active to false)
 */
const deleteJob = async (jobId, refereeId) => {
    const { error } = await supabaseAdmin
        .from('jobs')
        .update({
            is_active: false,
            updated_at: new Date().toISOString()
        })
        .eq('id', jobId)
        .eq('referee_id', refereeId);

    if (error) throw error;
    return true;
};

module.exports = {
    createJob,
    getJobById,
    listJobs,
    getJobsByReferee,
    updateJob,
    deleteJob
};
