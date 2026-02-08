const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { supabaseAdmin } = require('../config/supabase');
const { ROLES, TIERS } = require('../config/constants');

/**
 * Hash password
 */
const hashPassword = async (password) => {
    const salt = await bcrypt.genSalt(12);
    return bcrypt.hash(password, salt);
};

/**
 * Compare password with hash
 */
const comparePassword = async (password, hash) => {
    return bcrypt.compare(password, hash);
};

/**
 * Generate JWT token
 */
const generateToken = (userId) => {
    return jwt.sign(
        { userId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
};

/**
 * Register new user with email/password
 */
const register = async ({ email, password, name, role = ROLES.CANDIDATE }) => {
    // Check if user already exists
    const { data: existingUser } = await supabaseAdmin
        .from('users')
        .select('id')
        .eq('email', email)
        .single();

    if (existingUser) {
        const error = new Error('User with this email already exists');
        error.statusCode = 409;
        throw error;
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user
    const { data: user, error } = await supabaseAdmin
        .from('users')
        .insert({
            email,
            password_hash: passwordHash,
            name,
            role,
            tier: TIERS.FREE,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        })
        .select()
        .single();

    if (error) throw error;

    // Create role-specific profile
    if (role === ROLES.CANDIDATE) {
        await supabaseAdmin.from('profiles').insert({
            user_id: user.id,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        });
    } else if (role === ROLES.REFEREE) {
        await supabaseAdmin.from('referee_profiles').insert({
            user_id: user.id,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        });
    }

    // Generate token
    const token = generateToken(user.id);

    // Remove sensitive data
    delete user.password_hash;

    return { user, token };
};

/**
 * Login with email/password
 */
const login = async ({ email, password }) => {
    // Find user
    const { data: user, error } = await supabaseAdmin
        .from('users')
        .select('*')
        .eq('email', email)
        .single();

    if (error || !user) {
        const err = new Error('Invalid email or password');
        err.statusCode = 401;
        throw err;
    }

    // Check password
    const isValid = await comparePassword(password, user.password_hash);
    if (!isValid) {
        const err = new Error('Invalid email or password');
        err.statusCode = 401;
        throw err;
    }

    // Generate token
    const token = generateToken(user.id);

    // Remove sensitive data
    delete user.password_hash;

    return { user, token };
};

/**
 * Login/Register with Google OAuth
 */
const googleAuth = async ({ googleId, email, name, avatar }) => {
    // Check if user exists
    let { data: user } = await supabaseAdmin
        .from('users')
        .select('*')
        .eq('email', email)
        .single();

    if (!user) {
        // Create new user
        const { data: newUser, error } = await supabaseAdmin
            .from('users')
            .insert({
                email,
                name,
                google_id: googleId,
                avatar,
                role: ROLES.CANDIDATE,
                tier: TIERS.FREE,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            })
            .select()
            .single();

        if (error) throw error;
        user = newUser;

        // Create candidate profile
        await supabaseAdmin.from('profiles').insert({
            user_id: user.id,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        });
    } else if (!user.google_id) {
        // Link Google account to existing user
        await supabaseAdmin
            .from('users')
            .update({
                google_id: googleId,
                avatar: avatar || user.avatar,
                updated_at: new Date().toISOString()
            })
            .eq('id', user.id);
    }

    // Generate token
    const token = generateToken(user.id);

    // Remove sensitive data
    delete user.password_hash;

    return { user, token };
};

/**
 * Get user by ID
 */
const getUserById = async (userId) => {
    const { data: user, error } = await supabaseAdmin
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

    if (error) throw error;

    delete user.password_hash;
    return user;
};

module.exports = {
    register,
    login,
    googleAuth,
    getUserById,
    generateToken,
    hashPassword,
    comparePassword
};
