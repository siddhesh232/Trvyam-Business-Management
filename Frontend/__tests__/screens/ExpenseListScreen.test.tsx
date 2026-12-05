import React from 'react';
import { fireEvent, waitFor } from '@testing-library/react-native';
import { ExpenseListScreen } from '../../src/screens/Expenses/ExpenseListScreen';
import { businessService } from '../../src/services/businessService';
import { expenseService } from '../../src/services/expenseService';
import type { Expense } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { rangeForPreset } from '../../src/utils/dateUtils';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const { useEffect } = jest.requireActual('react');
  return { ...actual, useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('../../src/services/expenseService');
jest.mock('../../src/services/businessService');
const expenses = expenseService as jest.Mocked<typeof expenseService>;
const businesses = businessService as jest.Mocked<typeof businessService>;

const row = (over: Partial<Expense>): Expense => ({
  id: 1, businessId: 7, expenseDate: '2026-11-22', name: 'Stock', quantity: 2, unitPrice: 295, totalAmount: 590, inputGstAmount: 90, isInputGstEligible: true,
  purchasedByUserId: 2, purchasedByName: 'Asha Member', createdByUserId: 2, createdByName: 'Asha Member', createdAt: '2026-11-22T00:00:00Z', canEdit: true, canDelete: true, ...over,
});

const route = { key: 'ExpenseList', name: 'ExpenseList', params: { businessId: 7 } } as never;
const permissions = (granted: string[]) => ({ businessId: 7, role: 'Member' as const, permissions: Object.fromEntries(granted.map(g => [g, true])) as never });

describe('ExpenseListScreen', () => {
  beforeEach(() => {
    resetMocks(expenses, businesses);
    expenses.summary.mockResolvedValue({ businessId: 7, totalAmount: 1234567.5, count: 2, eligibleInputGst: 90 });
  });

  it('shows records and the total in Indian format for an Admin', async () => {
    expenses.list.mockResolvedValue({ items: [row({}), row({ id: 2, name: 'Rent', totalAmount: 1000 })], total: 2, page: 1, pageSize: 20 });
    businesses.myPermissions.mockResolvedValue(permissions([]));
    const { findByTestId, findByText } = renderWithStore(<ExpenseListScreen route={route} navigation={{ navigate: jest.fn() } as never} />, stateFor(adminUser));

    expect(await findByTestId('expense-1')).toBeTruthy();
    expect(await findByText('₹590.00')).toBeTruthy();
    expect(await findByText('₹12,34,567.50')).toBeTruthy();
  });

  it('hides the total and the add button from a member who only holds AddExpenses without the total permission', async () => {
    expenses.list.mockResolvedValue({ items: [row({})], total: 1, page: 1, pageSize: 20 });
    businesses.myPermissions.mockResolvedValue(permissions(['AddExpenses']));
    const { findByTestId, queryByTestId } = renderWithStore(<ExpenseListScreen route={route} navigation={{ navigate: jest.fn() } as never} />, stateFor(memberUser));

    expect(await findByTestId('add-expense')).toBeTruthy();
    expect(queryByTestId('expense-summary')).toBeNull();
    expect(expenses.summary).not.toHaveBeenCalled();
  });

  it('offers edit and delete only where the server says the caller may', async () => {
    expenses.list.mockResolvedValue({ items: [row({ id: 1 }), row({ id: 2, canEdit: false, canDelete: false })], total: 2, page: 1, pageSize: 20 });
    businesses.myPermissions.mockResolvedValue(permissions(['AddExpenses']));
    const navigate = jest.fn();
    const { findByTestId, queryByTestId } = renderWithStore(<ExpenseListScreen route={route} navigation={{ navigate } as never} />, stateFor(memberUser));

    expect(await findByTestId('delete-expense-1')).toBeTruthy();
    expect(queryByTestId('delete-expense-2')).toBeNull();
    fireEvent.press(await findByTestId('expense-1'));
    expect(navigate).toHaveBeenCalledWith('ExpenseForm', { businessId: 7, expenseId: 1 });
    fireEvent.press(await findByTestId('expense-2'));
    expect(navigate).toHaveBeenCalledTimes(1); // read-only row is not editable
  });

  it('asks for confirmation before deleting, then removes the row', async () => {
    expenses.list.mockResolvedValue({ items: [row({ id: 1 }), row({ id: 2, name: 'Rent' })], total: 2, page: 1, pageSize: 20 });
    expenses.remove.mockResolvedValue();
    businesses.myPermissions.mockResolvedValue(permissions([]));
    const { findByTestId, queryByTestId, getByTestId } = renderWithStore(<ExpenseListScreen route={route} navigation={{ navigate: jest.fn() } as never} />, stateFor(adminUser));

    fireEvent.press(await findByTestId('delete-expense-1'));
    expect(expenses.remove).not.toHaveBeenCalled();
    fireEvent.press(getByTestId('confirm-dialog-confirm'));
    await waitFor(() => expect(expenses.remove).toHaveBeenCalledWith(7, 1));
    await waitFor(() => expect(queryByTestId('expense-1')).toBeNull());
    expect(queryByTestId('expense-2')).toBeTruthy();
  });

  it('shows a clear message instead of a retry when the server answers 403', async () => {
    expenses.list.mockRejectedValue(new ApiError({ message: 'Forbidden', status: 403 }));
    businesses.myPermissions.mockResolvedValue(permissions([]));
    const { findByText } = renderWithStore(<ExpenseListScreen route={route} navigation={{ navigate: jest.fn() } as never} />, stateFor(memberUser));
    expect(await findByText('You do not have access to expenses in this business.')).toBeTruthy();
  });

  it('shows an empty state when nothing has been recorded', async () => {
    expenses.list.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });
    businesses.myPermissions.mockResolvedValue(permissions([]));
    const { findByText } = renderWithStore(<ExpenseListScreen route={route} navigation={{ navigate: jest.fn() } as never} />, stateFor(adminUser));
    expect(await findByText('No expenses yet')).toBeTruthy();
  });

  it('limits both the records and the total to the chosen date window, and says so when the window is empty', async () => {
    expenses.list.mockResolvedValue({ items: [row({})], total: 1, page: 1, pageSize: 20 });
    businesses.myPermissions.mockResolvedValue(permissions([]));
    const { findByTestId, findByText } = renderWithStore(<ExpenseListScreen route={route} navigation={{ navigate: jest.fn() } as never} />, stateFor(adminUser));
    await findByTestId('expense-1');
    expect(expenses.list).toHaveBeenLastCalledWith(7, expect.not.objectContaining({ from: expect.anything() }));

    expenses.list.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });
    fireEvent.press(await findByTestId('expense-range-month'));
    const month = rangeForPreset('month');
    await waitFor(() => expect(expenses.list).toHaveBeenLastCalledWith(7, expect.objectContaining({ ...month, page: 1 })));
    await waitFor(() => expect(expenses.summary).toHaveBeenLastCalledWith(7, month));
    expect(await findByText('No expenses in this period.')).toBeTruthy();
  });
});
