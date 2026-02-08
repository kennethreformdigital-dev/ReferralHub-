const { supabaseAdmin } = require('../config/supabase');

/**
 * Create a notification
 */
const createNotification = async ({ user_id, type, title, message, data = {} }) => {
    const { data: notification, error } = await supabaseAdmin
        .from('notifications')
        .insert({
            user_id,
            type,
            title,
            message,
            data,
            is_read: false,
            created_at: new Date().toISOString()
        })
        .select()
        .single();

    if (error) throw error;
    return notification;
};

/**
 * Get notifications for a user
 */
const getNotifications = async (userId, filters = {}) => {
    let query = supabaseAdmin
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    if (filters.unread_only) {
        query = query.eq('is_read', false);
    }

    // Pagination
    const limit = filters.limit || 20;
    const offset = filters.offset || 0;
    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;
    if (error) throw error;
    return { notifications: data, total: count };
};

/**
 * Get unread notification count
 */
const getUnreadCount = async (userId) => {
    const { count, error } = await supabaseAdmin
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_read', false);

    if (error) throw error;
    return count || 0;
};

/**
 * Mark notification as read
 */
const markAsRead = async (notificationId, userId) => {
    const { data: notification, error } = await supabaseAdmin
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .eq('user_id', userId)
        .select()
        .single();

    if (error) throw error;
    return notification;
};

/**
 * Mark all notifications as read
 */
const markAllAsRead = async (userId) => {
    const { error } = await supabaseAdmin
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('is_read', false);

    if (error) throw error;
    return true;
};

/**
 * Delete a notification
 */
const deleteNotification = async (notificationId, userId) => {
    const { error } = await supabaseAdmin
        .from('notifications')
        .delete()
        .eq('id', notificationId)
        .eq('user_id', userId);

    if (error) throw error;
    return true;
};

/**
 * Delete all read notifications
 */
const clearReadNotifications = async (userId) => {
    const { error } = await supabaseAdmin
        .from('notifications')
        .delete()
        .eq('user_id', userId)
        .eq('is_read', true);

    if (error) throw error;
    return true;
};

module.exports = {
    createNotification,
    getNotifications,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearReadNotifications
};
