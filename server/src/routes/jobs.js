const express = require('express');
const router = express.Router();
const jobService = require('../services/jobService');
const { authenticate, optionalAuth, requireReferee } = require('../middleware/auth');
const { checkJobPostLimit } = require('../middleware/tierLimit');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/jobs
 * List jobs with optional filters
 */
router.get('/', optionalAuth, asyncHandler(async (req, res) => {
    const filters = {
        company: req.query.company,
        location: req.query.location,
        type: req.query.type,
        visa_sponsorship: req.query.visa_sponsorship === 'true' ? true : undefined,
        remote_option: req.query.remote_option === 'true' ? true : undefined,
        salary_min: req.query.salary_min ? parseInt(req.query.salary_min) : undefined,
        salary_max: req.query.salary_max ? parseInt(req.query.salary_max) : undefined,
        search: req.query.search,
        limit: parseInt(req.query.limit) || 20,
        offset: parseInt(req.query.offset) || 0
    };

    const result = await jobService.listJobs(filters);
    res.json(result);
}));

/**
 * GET /api/jobs/my-posts
 * Get jobs posted by current user (referee)
 */
router.get('/my-posts', authenticate, requireReferee, asyncHandler(async (req, res) => {
    const jobs = await jobService.getJobsByReferee(req.user.id);
    res.json({ jobs });
}));

/**
 * GET /api/jobs/:id
 * Get job details
 */
router.get('/:id', optionalAuth, asyncHandler(async (req, res) => {
    const job = await jobService.getJobById(req.params.id);

    if (!job) {
        return res.status(404).json({
            error: 'Not Found',
            message: 'Job not found'
        });
    }

    res.json({ job });
}));

/**
 * POST /api/jobs
 * Create a new job posting (referee only)
 */
router.post('/', authenticate, requireReferee, checkJobPostLimit, asyncHandler(async (req, res) => {
    const { title, company, location, type, salary_min, salary_max, description,
        requirements, benefits, visa_sponsorship, remote_option, application_deadline } = req.body;

    // Validation
    if (!title || !company || !location) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'Title, company, and location are required'
        });
    }

    const job = await jobService.createJob(req.user.id, {
        title, company, location, type, salary_min, salary_max, description,
        requirements, benefits, visa_sponsorship, remote_option, application_deadline
    });

    res.status(201).json({
        message: 'Job created successfully',
        job,
        tierUsage: req.tierUsage
    });
}));

/**
 * PUT /api/jobs/:id
 * Update a job posting (owner only)
 */
router.put('/:id', authenticate, requireReferee, asyncHandler(async (req, res) => {
    const job = await jobService.updateJob(req.params.id, req.user.id, req.body);

    if (!job) {
        return res.status(404).json({
            error: 'Not Found',
            message: 'Job not found or you do not have permission to update it'
        });
    }

    res.json({
        message: 'Job updated successfully',
        job
    });
}));

/**
 * DELETE /api/jobs/:id
 * Delete a job posting (owner only)
 */
router.delete('/:id', authenticate, requireReferee, asyncHandler(async (req, res) => {
    await jobService.deleteJob(req.params.id, req.user.id);
    res.json({ message: 'Job deleted successfully' });
}));

module.exports = router;
