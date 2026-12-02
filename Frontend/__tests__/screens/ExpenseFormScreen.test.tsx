import React from 'react';
import { fireEvent, waitFor } from '@testing-library/react-native';
import { ExpenseFormScreen } from '../../src/screens/Expenses/ExpenseFormScreen';
import { expenseService } from '../../src/services/expenseService';
import type { Expense } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { initialExpenseState } from '../../src/store/reducers/expenseReducer';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/expenseService');
const expenses = expenseService as jest.Mocked<typeof expenseService>;

const saved: Expense = {
  id: 5, businessId: 7, expenseDate: '2026-11-22', name: 'Stock', quantity: 2, unitPrice: 295, totalAmount: 590, inputGstAmount: 90, isInputGstEligible: false,
  purchasedByUserId: 2, purchasedByName: 'Asha Member', createdByUserId: 2, createdByName: 'Asha Member', createdAt: '2026-11-22T00:00:00Z', canEdit: true, canDelete: true,
};
const addRoute = { key: 'f', name: 'ExpenseForm', params: { businessId: 7 } } as never;
const editRoute = { key: 'f', name: 'ExpenseForm', params: { businessId: 7, expenseId: 5 } } as never;

function fill(utils: ReturnType<typeof renderWithStore>, values: Record<string, string>) {
  Object.entries(values).forEach(([name, text]) => fireEvent.changeText(utils.getByTestId(`input-${name}`), text));
}

describe('ExpenseFormScreen', () => {
  beforeEach(() => resetMocks(expenses));

  it('blocks submission and shows messages for invalid input (no API call)', async () => {
    const utils = renderWithStore(<ExpenseFormScreen route={addRoute} navigation={{ goBack: jest.fn() } as never} />, stateFor(memberUser));
    fill(utils, { name: '', unitPrice: '1.234' });
    fireEvent.press(utils.getByTestId('expense-save'));

    expect(await utils.findByTestId('error-name')).toBeTruthy();
    expect(await utils.findByTestId('error-unitPrice')).toBeTruthy();
    expect(expenses.create).not.toHaveBeenCalled();
  });

  it('creates an expense with numbers, lets the server pick the purchaser for a member, and goes back', async () => {
    expenses.create.mockResolvedValue(saved);
    const goBack = jest.fn();
    const utils = renderWithStore(<ExpenseFormScreen route={addRoute} navigation={{ goBack } as never} />, stateFor(memberUser));
    fill(utils, { name: 'Stock', expenseDate: '2026-11-22', quantity: '2', unitPrice: '295', inputGstAmount: '90' });
    fireEvent(utils.getByTestId('gst-eligible'), 'valueChange', true);
    fireEvent.press(utils.getByTestId('expense-save'));

    await waitFor(() => expect(expenses.create).toHaveBeenCalledWith(7, {
      expenseDate: '2026-11-22', name: 'Stock', quantity: 2, unitPrice: 295, inputGstAmount: 90, isInputGstEligible: true, purchasedByUserId: null,
    }));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
    expect(utils.queryByTestId('purchased-by')).toBeNull(); // only Admin can choose someone else
  });

  it('shows server field errors on the matching input and stays on the screen', async () => {
    expenses.create.mockRejectedValue(new ApiError({ message: 'Validation failed', status: 400, fieldErrors: { Name: ['Name already used today'] } }));
    const goBack = jest.fn();
    const utils = renderWithStore(<ExpenseFormScreen route={addRoute} navigation={{ goBack } as never} />, stateFor(memberUser));
    fill(utils, { name: 'Stock', unitPrice: '10' });
    fireEvent.press(utils.getByTestId('expense-save'));

    expect(await utils.findByText('Name already used today')).toBeTruthy();
    expect(goBack).not.toHaveBeenCalled();
  });

  it('shows a general error banner for a non-field failure', async () => {
    expenses.create.mockRejectedValue(new ApiError({ message: 'Cannot reach the server', isNetworkError: true }));
    const utils = renderWithStore(<ExpenseFormScreen route={addRoute} navigation={{ goBack: jest.fn() } as never} />, stateFor(memberUser));
    fill(utils, { name: 'Stock', unitPrice: '10' });
    fireEvent.press(utils.getByTestId('expense-save'));
    expect(await utils.findByTestId('expense-form-error')).toBeTruthy();
  });

  it('pre-fills an existing expense and updates it, with the Admin able to pick the purchaser', async () => {
    expenses.update.mockResolvedValue({ ...saved, name: 'Stock (revised)', purchasedByUserId: 3 });
    const base = stateFor(adminUser);
    const utils = renderWithStore(<ExpenseFormScreen route={editRoute} navigation={{ goBack: jest.fn() } as never} />, {
      ...base,
      expense: { ...initialExpenseState, byBusiness: { 7: { items: [saved], total: 1, page: 1, status: 'succeeded', error: null } } },
      business: { ...base.business, details: { 7: { id: 7, name: 'Shree', isActive: true, members: [
        { userId: 2, name: 'Asha Member', username: 'asha', role: 'Member', assignedAt: '' },
        { userId: 3, name: 'Ravi Staff', username: 'ravi', role: 'Employee', assignedAt: '' },
      ] } as never } },
    });

    expect(utils.getByTestId('input-name').props.value).toBe('Stock');
    fireEvent.changeText(utils.getByTestId('input-name'), 'Stock (revised)');
    fireEvent.press(utils.getByTestId('purchaser-3'));
    fireEvent.press(utils.getByTestId('expense-save'));

    await waitFor(() => expect(expenses.update).toHaveBeenCalledWith(7, 5, expect.objectContaining({ name: 'Stock (revised)', purchasedByUserId: 3 })));
  });

  it('shows a message when the expense to edit is not in memory', () => {
    const utils = renderWithStore(<ExpenseFormScreen route={editRoute} navigation={{ goBack: jest.fn() } as never} />, stateFor(adminUser));
    expect(utils.getByText('This expense is no longer available.')).toBeTruthy();
  });
});
