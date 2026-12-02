/**
 * Focused Unit Tests: API Response Handling & Normalization
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import { extractArrayData, extractPaginatedData } from '../api/apiService';

describe('API Service - Data Unwrapping & Safe Normalization', () => {
  test('extractArrayData returns plain array directly', () => {
    const rawArray = [{ id: 1, name: 'Task 1' }, { id: 2, name: 'Task 2' }];
    const result = extractArrayData(rawArray);
    expect(result).toEqual(rawArray);
    expect(result.length).toBe(2);
  });

  test('extractArrayData unwraps DRF paginated { results: [...] } correctly', () => {
    const paginatedEnvelope = {
      count: 25,
      next: 'http://localhost:8000/api/tasks/?page=2',
      previous: null,
      results: [{ id: 10, title: 'Homework' }, { id: 11, title: 'Project' }],
    };
    const result = extractArrayData(paginatedEnvelope);
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBe(2);
    expect(result[0].title).toBe('Homework');
  });

  test('extractArrayData safely handles null, undefined, or error objects without throwing', () => {
    expect(extractArrayData(null)).toEqual([]);
    expect(extractArrayData(undefined)).toEqual([]);
    expect(extractArrayData({ detail: 'Not found' })).toEqual([]);
    expect(extractArrayData('unexpected string')).toEqual([]);
    expect(extractArrayData(12345, [{ fallback: true }])).toEqual([{ fallback: true }]);
  });

  test('extractPaginatedData preserves count and pagination links', () => {
    const paginatedInput = {
      count: 42,
      next: 'http://localhost:8000/api/items/?offset=20&limit=10',
      previous: 'http://localhost:8000/api/items/?offset=0&limit=10',
      results: [{ id: 1 }, { id: 2 }],
    };
    const normalized = extractPaginatedData(paginatedInput);
    expect(normalized.count).toBe(42);
    expect(normalized.next).toBe('http://localhost:8000/api/items/?offset=20&limit=10');
    expect(normalized.results.length).toBe(2);
  });

  test('extractPaginatedData converts plain array to valid PaginatedResponse', () => {
    const list = [{ id: 101 }, { id: 102 }, { id: 103 }];
    const normalized = extractPaginatedData(list);
    expect(normalized.count).toBe(3);
    expect(normalized.next).toBeNull();
    expect(normalized.previous).toBeNull();
    expect(normalized.results).toEqual(list);
  });
});
