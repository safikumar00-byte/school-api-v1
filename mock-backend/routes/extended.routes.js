const express = require('express');
const router = express.Router();
const extendedController = require('../controllers/extended.controller');

// Wallet
router.get('/wallet/balance/', extendedController.getWalletBalance);
router.get('/wallet/transactions/', extendedController.getWalletTransactions);
router.post('/wallet/topup/', extendedController.topupWallet);

// FoodCourt
router.get('/foodcourt/menu/', extendedController.getFoodCourtMenu);
router.post('/foodcourt/menu/', extendedController.addFoodCourtMenuItem);
router.get('/foodcourt/orders/', extendedController.getFoodCourtOrders);
router.post('/foodcourt/orders/', extendedController.createFoodCourtOrder);
router.patch('/foodcourt/orders/:id/', extendedController.updateFoodCourtOrder);

// Sports
router.get('/sports/teams/', extendedController.getSportsTeams);
router.post('/sports/teams/', extendedController.createSportsTeam);
router.post('/sports/teams/:id/join/', extendedController.joinSportsTeam);
router.get('/sports/matches/', extendedController.getSportsMatches);
router.post('/sports/matches/', extendedController.createSportsMatch);
router.patch('/sports/matches/:id/', extendedController.updateSportsMatch);
router.get('/sports/recommendations/', extendedController.getSportsRecommendations);
router.get('/sports/events/', extendedController.getSportsMatches);

// Library & E-Course
router.get('/library/resources/', extendedController.getLibraryResources);
router.post('/library/resources/:id/borrow/', extendedController.borrowLibraryResource);
router.post('/library/resources/:id/return/', extendedController.returnLibraryResource);
router.get('/library/catalog/', extendedController.getLibraryResources);
router.get('/library/ecourses/', extendedController.getECourses);
router.post('/library/ecourses/:id/enroll/', extendedController.enrollECourse);
router.patch('/library/ecourses/:id/progress/', extendedController.updateECourseProgress);
router.get('/library/ecourse/', extendedController.getECourses);

// Timesheet
router.get('/timesheet/', extendedController.getTimesheet);
router.post('/timesheet/', extendedController.createTimesheetEntry);

// Invoices
router.get('/invoices/', extendedController.getInvoices);
router.post('/invoices/', extendedController.createInvoice);
router.patch('/invoices/:id/', extendedController.updateInvoice);

// Expense Claims
router.get('/expenses/', extendedController.getExpenseClaims);
router.post('/expenses/', extendedController.createExpenseClaim);
router.patch('/expenses/:id/', extendedController.updateExpenseClaim);

// Rewards
router.get('/rewards/', extendedController.getRewards);
router.post('/rewards/redeem/', extendedController.redeemReward);
router.get('/rewards/achievements/', extendedController.getRewards);
router.get('/rewards/leaderboard/', extendedController.getRewardsLeaderboard);

// Performance
router.get('/performance/employee/', extendedController.getEmployeePerformance);
router.get('/performance/tasks/', extendedController.getTaskPerformance);
router.get('/teacher/performance/', extendedController.getEmployeePerformance);
router.get('/student/performance/', extendedController.getEmployeePerformance);

// Explore / Search
router.get('/explore/trending/', extendedController.searchExplore);
router.get('/explore/recommendations/', extendedController.searchExplore);
router.get('/search/', extendedController.searchExplore);

module.exports = router;
