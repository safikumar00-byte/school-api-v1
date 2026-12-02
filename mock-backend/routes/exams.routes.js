const express = require('express');
const router = express.Router();
const examsController = require('../controllers/exams.controller');

// Timetable, Exams & Types
router.get('/exams/', examsController.getExamTimetable);
router.post('/exams/', examsController.createExamSchedule);
router.get('/exam-timetable/', examsController.getExamTimetable);
router.post('/exam-timetable/', examsController.createExamSchedule);
router.patch('/exam-timetable/:id/', examsController.updateExamSchedule);
router.delete('/exam-timetable/:id/', examsController.deleteExamSchedule);
router.get('/exam-types/', examsController.getExamTypes);

// Marks & Analytics
router.get('/student-marks/', examsController.getStudentMarksTable);
router.post('/student-marks/', examsController.createStudentMark);
router.patch('/student-marks/:id/', examsController.updateStudentMark);
router.delete('/student-marks/:id/', examsController.deleteStudentMark);
router.get('/student-exam-marks/', examsController.getStudentExamMarks);
router.post('/student-exam-marks/', examsController.createStudentMark);
router.patch('/student-exam-marks/:id/', examsController.updateStudentMark);
router.delete('/student-exam-marks/:id/', examsController.deleteStudentMark);
router.get('/student-marks/analytics/', examsController.getStudentMarksAnalytics);
router.get('/student-marks-analytics/', examsController.getStudentMarksAnalytics);
router.get('/student-exam-marks/exam-analytics/', examsController.getStudentMarksAnalytics);

// Question Bank
router.get('/questions/', examsController.getQuestions);
router.post('/questions/', examsController.createQuestion);
router.delete('/questions/:id/', examsController.deleteQuestion);

// Academic Performance
router.get('/student-performance/', examsController.getStudentPerformance);
router.get('/teacher-performance/', examsController.getTeacherPerformance);

// Answers
router.get('/answers/', examsController.getAnswers);
router.post('/answers/', examsController.createAnswer);

module.exports = router;
