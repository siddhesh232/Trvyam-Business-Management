import React from 'react';
import { act, fireEvent } from '@testing-library/react-native';
import { AppNavigator } from '../../src/navigation/AppNavigator';
import { authService } from '../../src/services/authService';
import { businessService } from '../../src/services/businessService';
import { dashboardService } from '../../src/services/dashboardService';
import { logout } from '../../src/store/actions/authActions';
import { ApiError } from '../../src/utils/apiClient';
import { clearSession, saveRefreshToken } from '../../src/utils/storage';
import type { AuthResponse, ConsolidatedDashboard } from '../../src/types/api';
import { adminUser, memberUser, renderWithStore, resetMocks } from '../../test-utils/renderWithProviders';

// No artificial splash delay in tests.
jest.mock('../../src/constants/appConstants', () => ({
  appConstants: {
    appName: 'Trvyam Management', environment: 'test', apiBaseUrl: 'http://test/api/v1', requestTimeoutMs: 1000,
    splashMinMs: 0, keychainService: 'test', defaultPageSize: 20, passwordMinLength: 10,
  },
}));
jest.mock('../../src/services/authService');
jest.mock('../../src/services/businessService');
jest.mock('../../src/services/dashboardService');

const auth = authService as jest.Mocked<typeof authService>;
const businesses = businessService as jest.Mocked<typeof businessService>;
const dashboards = dashboardService as jest.Mocked<typeof dashboardService>;

const sessionFor = (user: AuthResponse['user']): AuthResponse => ({
  accessToken: 'a', accessTokenExpiresAt: '', refreshToken: 'r2', refreshTokenExpiresAt: '', user,
});

const consolidated: ConsolidatedDashboard = {
  businessCount: 1, totalCustomers: 4,
  sales: { grossSales: 2000, salesReturns: 500, netSales: 1500, totalSalesAmount: 2230, salesCount: 2, quantitySold: 6, outputGst: 140 },
  payments: { amountReceived: 1480, outstandingAmount: 750, refundsDue: 590 },
  expenses: { totalExpenses: 690, count: 2, eligibleInputGst: 90, expensesNetOfInputGst: 600 },
  profit: { netSales: 1500, expensesNetOfInputGst: 600, otherAdjustments: 30, netProfit: 930, outputGst: 140, eligibleInputGst: 90, netGstPayable: 50, cashFlow: 790, formula: 'f' },
  businesses: [{ businessId: 1, name: 'Shree Traders', isActive: true, netSales: 1500, totalExpenses: 690, netProfit: 930, amountReceived: 1480, outstandingAmount: 750 }],
};

describe('AppNavigator', () => {
  beforeEach(async () => {
    resetMocks(auth, businesses, dashboards);
    await clearSession();
  });

  it('shows the login screen when nobody is signed in', async () => {
    const { findByTestId, queryByTestId } = renderWithStore(<AppNavigator />);
    expect(await findByTestId('login-submit')).toBeTruthy();
    expect(queryByTestId('admin-dashboard')).toBeNull();
    expect(auth.refresh).not.toHaveBeenCalled();
  });

  it('restores an Admin session and shows the consolidated dashboard with formatted figures', async () => {
    await saveRefreshToken('r1');
    auth.refresh.mockResolvedValue(sessionFor(adminUser));
    dashboards.consolidated.mockResolvedValue(consolidated);

    const { findByTestId, findAllByText, findByText } = renderWithStore(<AppNavigator />);
    expect(await findByTestId('admin-dashboard')).toBeTruthy();
    expect((await findAllByText('₹1,500.00')).length).toBeGreaterThanOrEqual(1);   // net sales (stat card + business row)
    expect((await findAllByText('₹930.00')).length).toBeGreaterThanOrEqual(1);     // net profit
    expect(await findByText('Shree Traders')).toBeTruthy();
  });

  it('shows a member only their own businesses (no consolidated figures requested)', async () => {
    await saveRefreshToken('r1');
    auth.refresh.mockResolvedValue(sessionFor(memberUser));
    businesses.list.mockResolvedValue({ items: [{ id: 5, name: 'Corner Shop', category: 'Retail', isActive: true, memberCount: 2 }], total: 1, page: 1, pageSize: 20 });

    const { findByTestId, findByText } = renderWithStore(<AppNavigator />);
    expect(await findByTestId('member-dashboard')).toBeTruthy();
    expect(await findByText('Corner Shop')).toBeTruthy();
    expect(dashboards.consolidated).not.toHaveBeenCalled();
  });

  it('offers a retry when the server is unreachable at launch, then continues', async () => {
    await saveRefreshToken('r1');
    auth.refresh.mockRejectedValueOnce(new ApiError({ message: 'offline', isNetworkError: true }));
    auth.refresh.mockResolvedValueOnce(sessionFor(adminUser));
    dashboards.consolidated.mockResolvedValue(consolidated);

    const { findByTestId, getByText } = renderWithStore(<AppNavigator />);
    expect(await findByTestId('splash-error-screen')).toBeTruthy();
    fireEvent.press(getByText('Try again'));
    expect(await findByTestId('admin-dashboard')).toBeTruthy();
  });

  it('returns to the login screen the moment the user signs out (restricted screens are unmounted)', async () => {
    await saveRefreshToken('r1');
    auth.refresh.mockResolvedValue(sessionFor(adminUser));
    auth.logout.mockResolvedValue();
    dashboards.consolidated.mockResolvedValue(consolidated);

    const { findByTestId, queryByTestId, store } = renderWithStore(<AppNavigator />);
    await findByTestId('admin-dashboard');
    await act(async () => {
      await store.dispatch(logout());
    });
    expect(await findByTestId('login-submit')).toBeTruthy();
    expect(queryByTestId('admin-dashboard')).toBeNull();
  });

  it('shows the Members tab to the Admin only', async () => {
    await saveRefreshToken('r1');
    auth.refresh.mockResolvedValue(sessionFor(adminUser));
    dashboards.consolidated.mockResolvedValue(consolidated);
    const admin = renderWithStore(<AppNavigator />);
    await admin.findByTestId('admin-dashboard');
    expect(admin.getAllByText('Members').length).toBeGreaterThanOrEqual(1);
    admin.unmount();

    resetMocks(auth, businesses, dashboards);
    await saveRefreshToken('r1');
    auth.refresh.mockResolvedValue(sessionFor(memberUser));
    businesses.list.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });
    const member = renderWithStore(<AppNavigator />);
    await member.findByTestId('member-dashboard');
    expect(member.queryAllByText('Members')).toHaveLength(0);
  });
});
