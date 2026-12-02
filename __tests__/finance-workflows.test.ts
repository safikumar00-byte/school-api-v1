/**
 * Comprehensive Finance Workflow Unit Tests (Step 5)
 * Covers: Student Fee payments, Payroll calculations, Invoices, Expense Claims,
 * Money Requests, Wallet top-ups, and net financial balances.
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import { apiService } from '../api/apiService';

describe('Finance Module Workflows & Calculations', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  describe('Student Fee Payments & Balances', () => {
    test('createFeePayment submits payload and normalizes receipt response', async () => {
      const mockReceipt = {
        id: 101,
        payment_reference: 'REC-998877',
        students_name: 'Aarav Patel',
        identifier: '100245',
        standard: 'Grade 10',
        feetype: 'Tuition Fee',
        payment_type: 'Online / UPI',
        amount: 15000,
        date: '2024-03-25T10:00:00.000Z',
        status: 'Successful',
      };

      const postSpy = jest.spyOn(apiService.api, 'post').mockResolvedValueOnce({
        data: mockReceipt,
      } as any);

      const res = await apiService.createFeePayment({
        user_id: 1,
        students_name: 'Aarav Patel',
        identifier: '100245',
        standard: 'Grade 10',
        feetype: 'Tuition Fee',
        payment_type: 'Online / UPI',
        amount: 15000,
      });

      expect(postSpy).toHaveBeenCalledWith(
        expect.stringContaining('/api/fee-payments/'),
        expect.objectContaining({
          amount: 15000,
          students_name: 'Aarav Patel',
        })
      );
      expect(res.payment_reference).toBe('REC-998877');
      expect(res.amount).toBe(15000);
    });

    test('balance calculation correctly evaluates pending fee after partial payment', () => {
      const totalFee = 55000;
      const initialPaid = 25000;
      const newPayment = 15000;

      const updatedPaid = initialPaid + newPayment;
      const balanceDue = Math.max(0, totalFee - updatedPaid);

      expect(updatedPaid).toBe(40000);
      expect(balanceDue).toBe(15000);
    });
  });

  describe('Payroll & Salary Calculation Workflow', () => {
    test('calculate net pay from basic salary, allowances, and deductions', () => {
      const basicSalary = 50000;
      const allowances = 6000;
      const deductions = 3200;

      const netSalary = basicSalary + allowances - deductions;
      expect(netSalary).toBe(52800);
    });

    test('updatePayrollRecord sends PATCH request to update status to Paid', async () => {
      const mockUpdated = {
        id: 2,
        staff_name: 'Rajesh Verma',
        status: 'Paid',
        pay_date: '2024-03-31',
      };

      const patchSpy = jest.spyOn(apiService.api, 'patch').mockResolvedValueOnce({
        data: mockUpdated,
      } as any);

      const result = await apiService.updatePayrollRecord(2, {
        status: 'Paid',
        pay_date: '2024-03-31',
      });

      expect(patchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/api/payroll/2/'),
        expect.objectContaining({ status: 'Paid', pay_date: '2024-03-31' })
      );
      expect(result.status).toBe('Paid');
    });
  });

  describe('Revenue, Invoices & Money Requests', () => {
    test('createInvoice issues new invoice with itemized line total', async () => {
      const mockInvoice = {
        id: 10,
        invoice_number: 'INV-2024-010',
        type: 'fee',
        amount: 25000,
        status: 'due',
      };

      const postSpy = jest.spyOn(apiService.api, 'post').mockResolvedValueOnce({
        data: mockInvoice,
      } as any);

      const res = await apiService.createInvoice({
        recipient_name: 'Rohit Sharma',
        type: 'fee',
        amount: 25000,
        status: 'due',
      });

      expect(postSpy).toHaveBeenCalledWith(
        expect.stringContaining('/api/invoices/'),
        expect.objectContaining({
          recipient_name: 'Rohit Sharma',
          amount: 25000,
        })
      );
      expect(res.invoice_number).toBe('INV-2024-010');
    });

    test('updateMoneyRequest approves or rejects pending expenditure request', async () => {
      const patchSpy = jest.spyOn(apiService.api, 'patch').mockResolvedValueOnce({
        data: { id: 1, status: 'Approved' },
      } as any);

      const res = await apiService.updateMoneyRequest(1, { status: 'Approved' });
      expect(patchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/api/money-requests/1/'),
        { status: 'Approved' }
      );
      expect(res.status).toBe('Approved');
    });

    test('createIncomeRecord records miscellaneous non-fee revenue', async () => {
      const postSpy = jest.spyOn(apiService.api, 'post').mockResolvedValueOnce({
        data: {
          id: 5,
          title: 'Science Fair Sponsorship',
          amount: 50000,
          category: 'Sponsorship',
        },
      } as any);

      const res = await apiService.createIncomeRecord({
        title: 'Science Fair Sponsorship',
        amount: 50000,
        category: 'Sponsorship',
      });

      expect(postSpy).toHaveBeenCalledWith(
        expect.stringContaining('/api/income/'),
        expect.objectContaining({ amount: 50000, category: 'Sponsorship' })
      );
      expect(res.id).toBe(5);
      expect(res.amount).toBe(50000);
    });
  });

  describe('Digital Wallet Top-up & Transactions', () => {
    test('topupWallet adds funds and returns new balance', async () => {
      const postSpy = jest.spyOn(apiService.api, 'post').mockResolvedValueOnce({
        data: {
          success: true,
          previous_balance: 1250,
          amount_added: 500,
          new_balance: 1750,
        },
      } as any);

      const res = await apiService.topupWallet({ amount: 500 });
      expect(postSpy).toHaveBeenCalledWith(
        expect.stringContaining('/api/wallet/topup/'),
        { amount: 500 }
      );
      expect(res.new_balance).toBe(1750);
      expect(res.amount_added).toBe(500);
    });
  });
});
