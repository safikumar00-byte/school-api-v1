const express = require('express');
const router = express.Router();
const hostelController = require('../controllers/hostel.controller');

// Hostel Rooms, Beds & Student Allocations
router.get('/hostel-rooms/', hostelController.getHostelRooms);
router.post('/hostel-rooms/', hostelController.createHostelRoom);
router.patch('/hostel-rooms/:id/', hostelController.updateHostelRoom);
router.post('/hostel-rooms/:roomId/allocate/', hostelController.allocateStudentToRoom);

router.get('/hostel-beds/', hostelController.getHostelBeds);
router.post('/hostel-beds/:bedId/assign_student/', hostelController.assignBed);
router.post('/hostel-beds/:bedId/release/', hostelController.releaseBed);
router.post('/hostel-beds/transfer/', hostelController.transferBed);
router.get('/hostel-students/', hostelController.getHostelStudents);

// Visitors
router.get('/hostel-visitors/', hostelController.getHostelVisitors);
router.post('/hostel-visitors/', hostelController.createHostelVisitor);
router.post('/hostel-visitors/:visitorId/check_out/', hostelController.checkOutVisitor);
router.patch('/hostel-visitors/:visitorId/', hostelController.updateVisitorStatus);

// Meal Plans
router.get('/hostel-mealplans/', hostelController.getHostelMealPlans);
router.get('/hostel-meal-plans/', hostelController.getHostelMealPlans);
router.post('/hostel-mealplans/', hostelController.createMealPlan);
router.patch('/hostel-mealplans/:id/', hostelController.updateMealPlan);

// Products
router.get('/hostel-products/', hostelController.getHostelProducts);
router.post('/hostel-products/', hostelController.createHostelProduct);
router.patch('/hostel-products/:id/', hostelController.updateHostelProduct);

module.exports = router;
