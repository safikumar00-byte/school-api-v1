/**
 * Comprehensive Academic, Attendance, Examination & Performance Unit Tests (Step 6)
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import { apiService } from '../api/apiService';

describe('Academic, Attendance & Examination Workflows (Step 6)', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  describe('Classes, Classrooms & Timetables', () => {
    test('getAcademicClasses fetches branch-scoped classes', async () => {
      const spy = jest.spyOn(apiService.api, 'get').mockResolvedValueOnce({
        data: { count: 1, results: [{ id: 1, name: 'Grade 10 - Section A', student_count: 38 }] },
      } as any);

      const res = await apiService.getAcademicClasses({ branch: 1, academic_year: 1 });
      expect(spy).toHaveBeenCalledWith('/api/classes/', { params: { branch: 1, academic_year: 1 } });
      expect(res.results[0].student_count).toBe(38);
    });

    test('createClassroom & updateClassTimetable invoke expected API endpoints', async () => {
      const postSpy = jest.spyOn(apiService.api, 'post').mockResolvedValueOnce({
        data: { id: '10', name: 'Physics Lab', grade: 'Grade 11', roomNo: 'L-202' },
      } as any);

      const room = await apiService.createClassroom({
        name: 'Physics Lab',
        grade: 'Grade 11',
        roomNo: 'L-202',
      });
      expect(postSpy).toHaveBeenCalledWith('/api/classrooms/', expect.objectContaining({ roomNo: 'L-202' }));
      expect(room.id).toBe('10');

      const putSpy = jest.spyOn(apiService.api, 'put').mockResolvedValueOnce({
        data: { class_name: '10-A', day: 'Monday', period_index: 0 },
      } as any);

      await apiService.updateClassTimetable({
        class_name: '10-A',
        day: 'Monday',
        period_index: 0,
        slot: { subject: 'Mathematics', teacher: 'Priya Sharma', venue: 'R-101' },
      });
      expect(putSpy).toHaveBeenCalledWith('/api/class-timetable/', expect.objectContaining({ class_name: '10-A' }));
    });
  });

  describe('Attendance Recording & Summaries', () => {
    test('bulkCreateAttendance saves class roster and updates attendance summary', async () => {
      const spy = jest.spyOn(apiService.api, 'post').mockResolvedValueOnce({
        data: {
          detail: 'Saved attendance for 2 student(s) (2 created, 0 updated).',
          count: 2,
          dashboard: { total_students: 2, present_students: 1, absent_students: 1 },
        },
      } as any);

      const res = await apiService.bulkCreateAttendance({
        date: '2026-12-01',
        standard: 'Grade 10',
        section: 'Section A',
        records: [
          { student_id: 11, student_name: 'Rohan Verma', status: 'present' },
          { student_id: 7, student_name: 'Aarav Patel', status: 'absent' },
        ],
      });

      expect(spy).toHaveBeenCalledWith('/api/bulk-attendance/bulk-create/', expect.objectContaining({
        standard: 'Grade 10',
        section: 'Section A',
      }));
      expect(res.count).toBe(2);
      expect(res.dashboard.present_students).toBe(1);
    });
  });

  describe('Examinations, Grading & Performance', () => {
    test('createExamSchedule & createQuestion call mock backend routes', async () => {
      const examSpy = jest.spyOn(apiService.api, 'post').mockResolvedValueOnce({
        data: { id: 10, title: 'Calculus Midterm', class: '10-A', date: '2026-12-20' },
      } as any);

      const exam = await apiService.createExamSchedule({
        title: 'Calculus Midterm',
        subject: 'Mathematics',
        class: '10-A',
        date: '2026-12-20',
        time: '09:00',
      });
      expect(examSpy).toHaveBeenCalledWith('/api/exam-timetable/', expect.objectContaining({ class: '10-A' }));
      expect(exam.id).toBe(10);

      const qSpy = jest.spyOn(apiService.api, 'post').mockResolvedValueOnce({
        data: { id: '99', type: 'mcq', subject: 'Mathematics', marks: 2 },
      } as any);

      const q = await apiService.createQuestion({
        type: 'mcq',
        subject: 'Mathematics',
        question: '2 + 2 = ?',
        options: ['3', '4'],
        correctAnswer: '4',
        marks: 2,
      });
      expect(qSpy).toHaveBeenCalledWith('/api/questions/', expect.objectContaining({ correctAnswer: '4' }));
      expect(q.id).toBe('99');
    });

    test('createStudentMark & getStudentPerformance integrate student results', async () => {
      const markSpy = jest.spyOn(apiService.api, 'post').mockResolvedValueOnce({
        data: { id: 50, marks_obtained: 92, total_marks: 100, percentage: 92, grade: 'A+' },
      } as any);

      const mark = await apiService.createStudentMark({
        student_id: 11,
        student_name: 'Rohan Verma',
        subject_name: 'Physics',
        exam_type: 'Unit Test 1',
        marks_obtained: 92,
        total_marks: 100,
      });
      expect(markSpy).toHaveBeenCalledWith('/api/student-exam-marks/', expect.objectContaining({ marks_obtained: 92 }));
      expect(mark.grade).toBe('A+');

      const perfSpy = jest.spyOn(apiService.api, 'get').mockResolvedValueOnce({
        data: { results: [{ id: '11', name: 'Rohan Verma', overallGrade: 'A+', attendance: 96 }] },
      } as any);

      const perf = await apiService.getStudentPerformance({ branch: 1 });
      expect(perfSpy).toHaveBeenCalledWith('/api/student-performance/', { params: { branch: 1 } });
      expect(perf.results[0].overallGrade).toBe('A+');
    });
  });
});
