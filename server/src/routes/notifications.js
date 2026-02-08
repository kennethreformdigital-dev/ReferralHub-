const express = require('express');
const router = express.Router();
const notificationService = require('../services/notificationService');
const { authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/notifications
 * Get user's notifications
 */
router.get('/', authenticate, asyncHandler(async (req, res) => {
    const { unread_only, limit, offset } = req.query;

    const result = await notificationService.getNotifications(req.user.id, {
        unread_only: unread_only === 'true',
        limit: parseInt(limit) || 20,
        offset: parseInt(offset) || 0
    });

    res.json(result);
}));

/**
 * GET /api/notifications/unread-count
 * Get count of unread notifications
 */
router.get('/unread-count', authenticate, asyncHandler(async (req, res) => {
    const count = await notificationService.getUnreadCount(req.user.id);
    res.json({ unread_count: count });
}));

/**
 * PUT /api/notifications/:id/read
 * Mark a notification as read
 */
router.put('/:id/read', authenticate, asyncHandler(async (req, res) => {
    const notification = await notificationService.markAsRead(req.params.id, req.user.id);
    res.json({
        message: 'Notification marked as read',
        notification
    });
}));

/**
 * PUT /api/notifications/read-all
 * Mark all notifications as read
 */
router.put('/read-all', authenticate, asyncHandler(async (req, res) => {
    await notificationService.markAllAsRead(req.user.id);
    res.json({ message: 'All notifications marked as read' });
}));

/**
 * DELETE /api/notifications/:id
 * Delete a notification
 */
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
    await notificationService.deleteNotification(req.params.id, req.user.id);
    res.json({ message: 'Notification deleted' });
}));

/**
 * DELETE /api/notifications/clear-read
 * Delete all read notifications
 */
router.delete('/clear-read', authenticate, asyncHandler(async (req, res) => {
    await notificationService.clearReadNotifications(req.user.id);
    res.json({ message: 'Read notifications cleared' });
}));

module.exports = router;
