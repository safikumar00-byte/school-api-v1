const express = require('express');
const router = express.Router();
const transportController = require('../controllers/transport.controller');

// Vehicles
router.get('/transport-vehicles/', transportController.getVehicles);
router.get('/vehicles/', transportController.getVehicles);
router.post('/transport-vehicles/', transportController.createVehicle);
router.patch('/transport-vehicles/:id/', transportController.updateVehicle);
router.delete('/transport-vehicles/:id/', transportController.deleteVehicle);

// Trips
router.get('/transport-trips/', transportController.getTrips);
router.get('/trips/', transportController.getTrips);
router.post('/transport-trips/', transportController.createTrip);
router.patch('/transport-trips/:id/', transportController.updateTrip);
router.delete('/transport-trips/:id/', transportController.deleteTrip);

// Drivers
router.get('/transport-drivers/', transportController.getDrivers);
router.get('/drivers/', transportController.getDrivers);
router.post('/transport-drivers/', transportController.createDriver);

// Student Transport Assignments
router.get('/transport-assignments/', transportController.getTransportAssignments);
router.post('/transport-assignments/', transportController.assignStudentTransport);
router.delete('/transport-assignments/:id/', transportController.removeTransportAssignment);

module.exports = router;
