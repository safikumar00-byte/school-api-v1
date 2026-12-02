/**
 * Mock Auth Preview Routes
 * Mounts:
 * - POST /api/mock-auth/session/
 * - GET  /api/mock-auth/session/
 * - POST /api/mock-auth/logout/
 * - GET  /api/mock-auth/config/
 * - GET  /api/mock-auth/personas/
 * - POST /api/mock-auth/switch-persona/
 */

const express = require('express');
const router = express.Router();
const mockAuthController = require('./mock-auth.controller');

router.post('/mock-auth/session/', mockAuthController.handleCreateSession);
router.get('/mock-auth/session/', mockAuthController.handleGetSession);
router.post('/mock-auth/logout/', mockAuthController.handleLogout);
router.get('/mock-auth/config/', mockAuthController.handleGetConfig);
router.get('/mock-auth/personas/', mockAuthController.handleGetPersonas);
router.post('/mock-auth/switch-persona/', mockAuthController.handleSwitchPersona);

module.exports = router;
