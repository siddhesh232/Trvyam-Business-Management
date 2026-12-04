import React from 'react';
import { fireEvent, waitFor } from '@testing-library/react-native';
import { BusinessDetailScreen } from '../../src/screens/Business/BusinessDetailScreen';
import { businessService } from '../../src/services/businessService';
import { dashboardService } from '../../src/services/dashboardService';
import type { BusinessDashboard, BusinessDetail } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const { useEffect } = jest.requireActual('react');
  return { ...actual, useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('../../src/services/businessService');
jest.mock('../../src/services/dashboardService');
const businesses = businessService as jest.Mocked<typeof businessService>;
const dashboards = dashboardService as jest.Mocked<typeof dashboardService>;

const detail: BusinessDetail = {
  id: 7, name: 'Shree Traders', category: 'Retail', gstNumber: '27ABCDE1234F1Z0', addressLine: '12 Market Road, Pune', isActive: true,
  members: [
    { userId: 2, name: 'Asha Member', username: 'asha', role: 'Member', assignedAt: '2026-11-01T00:00:00Z' },
    { userId: 3, name: 'Ravi Staff', username: 'ravi', role: 'Employee', assignedAt: '2026-11-02T00:00:00Z' },
  ],
};

const fullDashboard: BusinessDashboard = {
  businessId: 7, businessName: 'Shree Traders', totalCustomers: 3,
  sales: { grossSales: 2000, salesReturns: 500, netSales: 1500, totalSalesAmount: 2230, salesCount: 2, quantitySold: 6, outputGst: 140 },
  payments: { amountReceived: 1480, outstandingAmount: 750, refundsDue: 590 },
  expenses: { totalExpenses: 690, count: 2, eligibleInputGst: 90, expensesNetOfInputGst: 600 },
  profit: { netSales: 1500, expensesNetOfInputGst: 600, otherAdjustments: 30, netProfit: 930, outputGst: 140, eligibleInputGst: 90, netGstPayable: 50, cashFlow: 790, formula: 'Net profit = Net sales - expenses + adjustments.' },
  expenseByMember: { basis: 'PurchasedBy', basisLabel: 'Grouped by the member who PURCHASED the item', grandTotal: 690, rows: [{ userId: 2, name: 'Asha Member', totalAmount: 690, count: 2 }] },
  recentSales: [{ id: 1, orderDate: '2026-11-23', customerName: 'Meena Patel', finalAmount: 1180 }],
  recentExpenses: [{ id: 9, expenseDate: '2026-11-22', name: 'Stock', totalAmount: 590, purchasedByName: 'Asha Member', createdByName: 'Site Admin' }],
};

const route = { key: 'BusinessDetail', name: 'BusinessDetail', params: { businessId: 7, name: 'Shree Traders' } } as never;
const renderScreen = (user = adminUser) => renderWithStore(<BusinessDetailScreen route={route} navigation={{} as never} />, stateFor(user));

describe('BusinessDetailScreen', () => {
  beforeEach(() => {
    resetMocks(businesses, dashboards);
    businesses.get.mockResolvedValue(detail);
    businesses.myPermissions.mockResolvedValue({ businessId: 7, role: 'Admin', permissions: {} as never });
  });

  it('shows every section the API returned, with figures formatted for India', async () => {
    dashboards.business.mockResolvedValue(fullDashboard);
    const { findByTestId, findByText, getByTestId } = renderScreen();

    expect(await findByTestId('profit-figures')).toBeTruthy();
    expect(await findByText('₹930.00')).toBeTruthy();                // net profit
    expect(getByTestId('sales-figures')).toBeTruthy();
    expect(getByTestId('payment-figures')).toBeTruthy();
    expect(getByTestId('expense-figures')).toBeTruthy();
    expect(getByTestId('recent-sales')).toBeTruthy();
    expect(getByTestId('recent-expenses')).toBeTruthy();
    expect(await findByText('Grouped by the member who PURCHASED the item')).toBeTruthy();
    expect(getByTestId('breakdown-total').props.children).toBe('₹690.00');
    expect(await findByText('Refunds due')).toBeTruthy();            // only shown when something is actually owed back
  });

  it('shows only the sections the server returned for a restricted member (never zero-fills hidden data)', async () => {
    const { sales } = fullDashboard;
    dashboards.business.mockResolvedValue({ businessId: 7, businessName: 'Shree Traders', totalCustomers: 3, sales, recentSales: fullDashboard.recentSales });
    const { findByTestId, queryByTestId } = renderScreen(memberUser);

    expect(await findByTestId('sales-figures')).toBeTruthy();
    expect(queryByTestId('profit-figures')).toBeNull();
    expect(queryByTestId('expense-figures')).toBeNull();
    expect(queryByTestId('payment-figures')).toBeNull();
    expect(queryByTestId('member-breakdown')).toBeNull();
    expect(queryByTestId('no-figures')).toBeNull();
  });

  it('explains when no financial figures are enabled for the member', async () => {
    dashboards.business.mockResolvedValue({ businessId: 7, businessName: 'Shree Traders', totalCustomers: 0 });
    const { findByTestId, queryByTestId } = renderScreen(memberUser);
    expect(await findByTestId('no-figures')).toBeTruthy();
    expect(queryByTestId('sales-figures')).toBeNull();
  });

  it('lists the business team with roles', async () => {
    dashboards.business.mockResolvedValue(fullDashboard);
    const { findByTestId, findAllByText, findByText } = renderScreen();
    expect(await findByTestId('business-team')).toBeTruthy();
    expect((await findAllByText('Asha Member')).length).toBeGreaterThanOrEqual(1);   // also appears in the member-wise breakdown
    expect(await findByText('Employee')).toBeTruthy();
    expect(await findByText('GSTIN 27ABCDE1234F1Z0')).toBeTruthy();
  });

  it('reloads the figures for the selected period', async () => {
    dashboards.business.mockResolvedValue(fullDashboard);
    const { findByTestId, getByTestId } = renderScreen();
    await findByTestId('sales-figures');
    expect(dashboards.business).toHaveBeenLastCalledWith(7, {});          // "All time": no filter

    fireEvent.press(getByTestId('range-month'));
    await waitFor(() => expect(dashboards.business).toHaveBeenCalledTimes(2));
    const range = dashboards.business.mock.calls[1][1] as { from: string; to: string };
    expect(range.from).toMatch(/^\d{4}-\d{2}-01$/);
    expect(range.to >= range.from).toBe(true);
  });

  it('offers a retry when the dashboard cannot be loaded', async () => {
    businesses.get.mockRejectedValue(new ApiError({ message: 'offline', isNetworkError: true }));
    dashboards.business.mockRejectedValueOnce(new ApiError({ message: 'Cannot reach the server.', isNetworkError: true }));
    const { findByTestId, getByText } = renderScreen();
    expect(await findByTestId('error-state')).toBeTruthy();

    businesses.get.mockResolvedValue(detail);
    dashboards.business.mockResolvedValue(fullDashboard);
    fireEvent.press(getByText('Try again'));
    expect(await findByTestId('profit-figures')).toBeTruthy();
  });

  describe('module entry points', () => {
    it('shows the Expenses entry to an Admin and opens the list', async () => {
      dashboards.business.mockResolvedValue(fullDashboard);
      const navigate = jest.fn();
      const { findByTestId } = renderWithStore(<BusinessDetailScreen route={route} navigation={{ navigate } as never} />, stateFor(adminUser));
      fireEvent.press(await findByTestId('open-expenses'));
      expect(navigate).toHaveBeenCalledWith('ExpenseList', { businessId: 7, name: 'Shree Traders' });
    });

    it('hides the Expenses entry from a member without any expense permission', async () => {
      dashboards.business.mockResolvedValue({ businessId: 7, businessName: 'Shree Traders', totalCustomers: 0 });
      businesses.myPermissions.mockResolvedValue({ businessId: 7, role: 'Member', permissions: { ViewBusiness: true } as never });
      const { findByTestId, queryByTestId } = renderScreen(memberUser);
      expect(await findByTestId('no-figures')).toBeTruthy();
      expect(queryByTestId('open-expenses')).toBeNull();
    });

    it('shows the Products entry only to a member who may view products and opens the catalogue', async () => {
      dashboards.business.mockResolvedValue({ businessId: 7, businessName: 'Shree Traders', totalCustomers: 0 });
      businesses.myPermissions.mockResolvedValue({ businessId: 7, role: 'Member', permissions: { ViewProducts: true } as never });
      const navigate = jest.fn();
      const withNav = renderWithStore(<BusinessDetailScreen route={route} navigation={{ navigate } as never} />, stateFor(memberUser));
      fireEvent.press(await withNav.findByTestId('open-catalog'));
      expect(navigate).toHaveBeenCalledWith('BusinessCatalog', { businessId: 7, name: 'Shree Traders' });
      expect(withNav.queryByTestId('open-expenses')).toBeNull();
    });

    it('hides the Products entry from a member without ViewProducts', async () => {
      dashboards.business.mockResolvedValue({ businessId: 7, businessName: 'Shree Traders', totalCustomers: 0 });
      businesses.myPermissions.mockResolvedValue({ businessId: 7, role: 'Member', permissions: { ViewBusiness: true } as never });
      const { findByTestId, queryByTestId } = renderScreen(memberUser);
      expect(await findByTestId('no-figures')).toBeTruthy();
      expect(queryByTestId('open-catalog')).toBeNull();
    });

    it('shows the Customers entry to a member who may only add customers and opens the list', async () => {
      dashboards.business.mockResolvedValue({ businessId: 7, businessName: 'Shree Traders', totalCustomers: 0 });
      businesses.myPermissions.mockResolvedValue({ businessId: 7, role: 'Member', permissions: { AddCustomers: true } as never });
      const navigate = jest.fn();
      const utils = renderWithStore(<BusinessDetailScreen route={route} navigation={{ navigate } as never} />, stateFor(memberUser));
      fireEvent.press(await utils.findByTestId('open-customers'));
      expect(navigate).toHaveBeenCalledWith('CustomerList', { businessId: 7, name: 'Shree Traders' });
    });

    it('shows the Sales entry only to a member who may view sales and opens the list', async () => {
      dashboards.business.mockResolvedValue({ businessId: 7, businessName: 'Shree Traders', totalCustomers: 0 });
      businesses.myPermissions.mockResolvedValue({ businessId: 7, role: 'Member', permissions: { ViewSales: true } as never });
      const navigate = jest.fn();
      const utils = renderWithStore(<BusinessDetailScreen route={route} navigation={{ navigate } as never} />, stateFor(memberUser));
      fireEvent.press(await utils.findByTestId('open-sales'));
      expect(navigate).toHaveBeenCalledWith('SaleList', { businessId: 7, name: 'Shree Traders' });
    });

    it('hides the Sales entry from a member who may only add sales', async () => {
      dashboards.business.mockResolvedValue({ businessId: 7, businessName: 'Shree Traders', totalCustomers: 0 });
      businesses.myPermissions.mockResolvedValue({ businessId: 7, role: 'Member', permissions: { AddSales: true } as never });
      const { findByTestId, queryByTestId } = renderScreen(memberUser);
      expect(await findByTestId('no-figures')).toBeTruthy();
      expect(queryByTestId('open-sales')).toBeNull();
    });

    it('hides the Customers entry from a member without any customer permission', async () => {
      dashboards.business.mockResolvedValue({ businessId: 7, businessName: 'Shree Traders', totalCustomers: 0 });
      businesses.myPermissions.mockResolvedValue({ businessId: 7, role: 'Member', permissions: { ViewBusiness: true } as never });
      const { findByTestId, queryByTestId } = renderScreen(memberUser);
      expect(await findByTestId('no-figures')).toBeTruthy();
      expect(queryByTestId('open-customers')).toBeNull();
    });

    it('shows the Expenses entry to a member who may add expenses', async () => {
      dashboards.business.mockResolvedValue({ businessId: 7, businessName: 'Shree Traders', totalCustomers: 0 });
      businesses.myPermissions.mockResolvedValue({ businessId: 7, role: 'Member', permissions: { AddExpenses: true } as never });
      const { findByTestId } = renderScreen(memberUser);
      expect(await findByTestId('open-expenses')).toBeTruthy();
    });
  });

  describe('administration entry points', () => {
    it('shows Admin the edit and team shortcuts and navigates', async () => {
      dashboards.business.mockResolvedValue(fullDashboard);
      const navigate = jest.fn();
      const { findByTestId } = renderWithStore(<BusinessDetailScreen route={route} navigation={{ navigate } as never} />, stateFor(adminUser));
      fireEvent.press(await findByTestId('edit-business'));
      expect(navigate).toHaveBeenCalledWith('BusinessForm', { businessId: 7 });
      fireEvent.press(await findByTestId('manage-team'));
      expect(navigate).toHaveBeenCalledWith('BusinessTeam', { businessId: 7 });
    });

    it('never shows them to a member', async () => {
      dashboards.business.mockResolvedValue({ businessId: 7, businessName: 'Shree Traders', totalCustomers: 0 });
      businesses.myPermissions.mockResolvedValue({ businessId: 7, role: 'Member', permissions: { AddExpenses: true } as never });
      const { findByTestId, queryByTestId } = renderScreen(memberUser);
      await findByTestId('open-expenses');
      expect(queryByTestId('business-admin')).toBeNull();
      expect(queryByTestId('edit-business')).toBeNull();
    });
  });
});
