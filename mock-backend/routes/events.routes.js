const express = require('express');
const router = express.Router();
const eventsController = require('../controllers/events.controller');

// Events
router.get('/events/', eventsController.getEvents);
router.post('/events/', eventsController.createEvent);
router.get('/events/:id/', eventsController.getEventById);
router.put('/events/:id/', eventsController.updateEvent);
router.patch('/events/:id/', eventsController.updateEvent);
router.delete('/events/:id/', eventsController.deleteEvent);
router.post('/events/:id/rsvp/', eventsController.rsvpEvent);

// Announcements
router.get('/announcements/', eventsController.getAnnouncements);
router.post('/announcements/', eventsController.createAnnouncement);
router.get('/announcements/:id/', eventsController.getAnnouncementById);
router.put('/announcements/:id/', eventsController.updateAnnouncement);
router.patch('/announcements/:id/', eventsController.updateAnnouncement);
router.delete('/announcements/:id/', eventsController.deleteAnnouncement);
router.post('/announcements/:id/mark-read/', eventsController.markAnnouncementRead);

// Notifications & Preferences
router.get('/notifications/preferences/', eventsController.getNotificationPreferences);
router.put('/notifications/preferences/', eventsController.updateNotificationPreferences);
router.patch('/notifications/preferences/', eventsController.updateNotificationPreferences);
router.post('/notifications/mark-all-read/', eventsController.markAllNotificationsRead);
router.get('/notifications/', eventsController.getNotifications);
router.patch('/notifications/:id/', eventsController.markNotificationRead);
router.get('/notification-types/', eventsController.getNotificationTypes);

module.exports = router;
