import { dashboardService } from '../../src/services/dashboardService';
import { fetchBusinessDashboard } from '../../src/store/actions/dashboardActions';
import { logout } from '../../src/store/actions/authActions';
import { createAppStore } from '../../src/store/store';
import type { BusinessDashboard } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { authService } from '../../src/services/authService';
import { resetMocks } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/dashboardService');
jest.mock('../../src/services/authService');
const service = dashboardService as jest.Mocked<typeof dashboardService>;
const auth = authService as jest.Mocked<typeof authService>;

const dash = (netSales: number): BusinessDashboard => ({
  businessId: 7, businessName: 'Shree', totalCustomers: 1,
  sales: { grossSales: netSales, salesReturns: 0, netSales, totalSalesAmount: netSales, salesCount: 1, quantitySold: 1, outputGst: 0 },
});

describe('per-business dashboard state', () => {
  beforeEach(() => resetMocks(service, auth));

  it('keeps previously loaded figures visible while refreshing or after a failed refresh', async () => {
    const store = createAppStore();
    service.business.mockResolvedValueOnce(dash(100));
    await store.dispatch(fetchBusinessDashboard({ businessId: 7 }));
    expect(store.getState().dashboard.byBusiness[7]).toMatchObject({ status: 'succeeded', data: { sales: { netSales: 100 } } });

    service.business.mockRejectedValueOnce(new ApiError({ message: 'offline', isNetworkError: true }));
    await store.dispatch(fetchBusinessDashboard({ businessId: 7 }));
    expect(store.getState().dashboard.byBusiness[7]).toMatchObject({ status: 'failed', data: { sales: { netSales: 100 } } });
  });

  it('keeps businesses separate and wipes everything on sign-out', async () => {
    const store = createAppStore();
    service.business.mockResolvedValue(dash(100));
    await store.dispatch(fetchBusinessDashboard({ businessId: 7 }));
    service.business.mockResolvedValue({ ...dash(250), businessId: 8 });
    await store.dispatch(fetchBusinessDashboard({ businessId: 8 }));
    expect(Object.keys(store.getState().dashboard.byBusiness)).toEqual(['7', '8']);

    auth.logout.mockResolvedValue();
    await store.dispatch(logout());
    expect(store.getState().dashboard.byBusiness).toEqual({});
  });
});
