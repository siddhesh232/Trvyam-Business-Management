import React from 'react';
import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { ExpenseByMemberScreen } from '../../src/screens/Expenses/ExpenseByMemberScreen';
import { ExpenseListScreen } from '../../src/screens/Expenses/ExpenseListScreen';
import { businessService } from '../../src/services/businessService';
import { expenseService } from '../../src/services/expenseService';
import { fetchExpensesByMember, fetchExpenseSummary, saveExpense } from '../../src/store/actions/expenseActions';
import { initialBusinessState } from '../../src/store/reducers/businessReducer';
import { createAppStore } from '../../src/store/store';
import type { ExpenseByMember, MyPermissions, PermissionKey } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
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

const purchased: ExpenseByMember = { businessId: 7, basis: 'PurchasedBy', basisLabel: 'Grouped by the member who PURCHASED the item', grandTotal: 1500, rows: [{ userId: 2, name: 'Asha Member', totalAmount: 1000, count: 3 }, { userId: 3, name: 'Ravi Member', totalAmount: 500, count: 1 }] };
const entered: ExpenseByMember = { ...purchased, basis: 'CreatedBy', basisLabel: 'Grouped by the user who ENTERED the record', grandTotal: 1500, rows: [{ userId: 1, name: 'Admin', totalAmount: 1500, count: 4 }] };
const perms = (...granted: PermissionKey[]): MyPermissions => ({ businessId: 7, role: 'Member', permissions: Object.fromEntries(granted.map(p => [p, true])) as never });
const memberState = (...granted: PermissionKey[]) => ({ ...stateFor(memberUser), business: { ...initialBusinessState, permissionsByBusiness: { 7: perms(...granted) } } });
const route = { key: 'm', name: 'ExpenseByMember', params: { businessId: 7 } } as never;
const settle = () => act(async () => {});

describe('ExpenseByMemberScreen', () => {
  beforeEach(() => {
    resetMocks(expenses, businesses);
    businesses.myPermissions.mockResolvedValue(perms('ViewMemberWiseExpenses'));
  });

  it('shows each member with their total and record count, and the grand total with its basis label', async () => {
    expenses.byMember.mockResolvedValue(purchased);
    const utils = renderWithStore(<ExpenseByMemberScreen route={route} navigation={{} as never} />, memberState('ViewMemberWiseExpenses'));
    expect(await utils.findByTestId('member-row-2')).toBeTruthy();
    expect(utils.getByText('Asha Member')).toBeTruthy();
    expect(utils.getByText('3 records')).toBeTruthy();
    expect(utils.getByText('₹1,000.00')).toBeTruthy();
    expect(utils.getByText('Grouped by the member who PURCHASED the item')).toBeTruthy();
    expect(utils.getByText('₹1,500.00')).toBeTruthy();
    expect(expenses.byMember).toHaveBeenCalledWith(7, { basis: 'PurchasedBy' });
  });

  it('switches the grouping basis and never shows the previous basis under the new tab', async () => {
    expenses.byMember.mockResolvedValueOnce(purchased).mockResolvedValueOnce(entered);
    const utils = renderWithStore(<ExpenseByMemberScreen route={route} navigation={{} as never} />, memberState('ViewMemberWiseExpenses'));
    await utils.findByTestId('member-row-2');
    fireEvent.press(utils.getByTestId('basis-entered'));
    expect(await utils.findByTestId('member-row-1')).toBeTruthy();
    expect(utils.queryByTestId('member-row-2')).toBeNull();
    expect(expenses.byMember).toHaveBeenLastCalledWith(7, { basis: 'CreatedBy' });
  });

  it('shows an empty state and a retryable error', async () => {
    expenses.byMember.mockResolvedValueOnce({ ...purchased, grandTotal: 0, rows: [] });
    const a = renderWithStore(<ExpenseByMemberScreen route={route} navigation={{} as never} />, memberState('ViewMemberWiseExpenses'));
    expect(await a.findByText('No expenses to group yet')).toBeTruthy();
    a.unmount();
    expenses.byMember.mockRejectedValueOnce(new ApiError({ message: 'Server is down', status: 500 }));
    const b = renderWithStore(<ExpenseByMemberScreen route={route} navigation={{} as never} />, memberState('ViewMemberWiseExpenses'));
    expect(await b.findByText('Server is down')).toBeTruthy();
  });

  it('does not request anything without the permission', async () => {
    businesses.myPermissions.mockResolvedValue(perms('ViewExpenseTotal'));
    const utils = renderWithStore(<ExpenseByMemberScreen route={route} navigation={{} as never} />, memberState('ViewExpenseTotal'));
    expect(await utils.findByText('You do not have access to member-wise expenses in this business.')).toBeTruthy();
    await settle();
    expect(expenses.byMember).not.toHaveBeenCalled();
  });

  it('is open to the Admin', async () => {
    businesses.myPermissions.mockResolvedValue(perms());
    expenses.byMember.mockResolvedValue(purchased);
    const utils = renderWithStore(<ExpenseByMemberScreen route={route} navigation={{} as never} />, stateFor(adminUser));
    expect(await utils.findByTestId('member-grand-total')).toBeTruthy();
  });
});

describe('member-wise totals in the store and entry point', () => {
  beforeEach(() => resetMocks(expenses, businesses));

  it('drops cached member totals when an expense is saved, since they are now out of date', async () => {
    const store = createAppStore();
    expenses.byMember.mockResolvedValueOnce(purchased);
    expenses.summary.mockResolvedValueOnce({ businessId: 7, totalAmount: 1500, count: 4, eligibleInputGst: 0 });
    await store.dispatch(fetchExpensesByMember({ businessId: 7 }));
    await store.dispatch(fetchExpenseSummary({ businessId: 7 }));
    expect(store.getState().expense.byMemberByBusiness[7].grandTotal).toBe(1500);
    expect(store.getState().expense.summaryByBusiness[7].totalAmount).toBe(1500);
    expenses.create.mockResolvedValueOnce({ id: 9, businessId: 7 } as never);
    await store.dispatch(saveExpense({ businessId: 7, body: {} as never }));
    expect(store.getState().expense.byMemberByBusiness[7]).toBeUndefined();
    expect(store.getState().expense.summaryByBusiness[7]).toBeUndefined();
  });

  const listProps = (navigate = jest.fn()) => ({ route: { key: 'l', name: 'ExpenseList', params: { businessId: 7 } } as never, navigation: { navigate } as never });

  it('offers the member-wise screen on the expense list only with ViewMemberWiseExpenses', async () => {
    expenses.list.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });
    expenses.summary.mockResolvedValue({ businessId: 7, totalAmount: 0, count: 0, eligibleInputGst: 0 });
    businesses.myPermissions.mockResolvedValue(perms('ViewMemberWiseExpenses', 'ViewExpenses' as PermissionKey));
    const navigate = jest.fn();
    const withIt = renderWithStore(<ExpenseListScreen {...listProps(navigate)} />, memberState('ViewMemberWiseExpenses'));
    fireEvent.press(await withIt.findByTestId('open-member-wise'));
    expect(navigate).toHaveBeenCalledWith('ExpenseByMember', { businessId: 7 });
    withIt.unmount();

    businesses.myPermissions.mockResolvedValue(perms('AddExpenses'));
    const without = renderWithStore(<ExpenseListScreen {...listProps()} />, memberState('AddExpenses'));
    await waitFor(() => expect(without.getByTestId('add-expense')).toBeTruthy());
    expect(without.queryByTestId('open-member-wise')).toBeNull();
  });
});
