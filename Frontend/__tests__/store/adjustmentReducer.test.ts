import { createAdjustment, deleteAdjustment, fetchAdjustments } from '../../src/store/actions/adjustmentActions';
import { logout } from '../../src/store/actions/authActions';
import { createAppStore } from '../../src/store/store';
import { adjustmentService } from '../../src/services/adjustmentService';
import type { Adjustment } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { resetMocks } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/adjustmentService');
const service = adjustmentService as jest.Mocked<typeof adjustmentService>;
const adj = (id: number, over: Partial<Adjustment> = {}): Adjustment => ({ id, businessId: 7, adjustmentDate: '2026-12-02', type: 'OtherIncome', direction: 'IncreasesProfit', amount: 100, signedAmount: 100, description: `A${id}`, createdByName: 'Site Admin', createdAt: '2026-12-02T10:00:00Z', ...over });
const body = { adjustmentDate: '2026-12-02', type: 'Loss' as const, direction: 'DecreasesProfit' as const, amount: 50, description: 'Theft' };

describe('adjustment slice', () => {
  beforeEach(() => resetMocks(service));

  it('stores pages without duplicates', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [adj(1), adj(2)], total: 3, page: 1, pageSize: 2 });
    await store.dispatch(fetchAdjustments({ businessId: 7, page: 1, pageSize: 2 }));
    service.list.mockResolvedValueOnce({ items: [adj(2), adj(3)], total: 3, page: 2, pageSize: 2 });
    await store.dispatch(fetchAdjustments({ businessId: 7, page: 2, pageSize: 2 }));
    expect(store.getState().adjustment.byBusiness[7].items.map(a => a.id)).toEqual([1, 2, 3]);
  });

  it('keeps a failed load as an error', async () => {
    const store = createAppStore();
    service.list.mockRejectedValueOnce(new ApiError({ message: 'Forbidden', status: 403 }));
    await store.dispatch(fetchAdjustments({ businessId: 7 }));
    expect(store.getState().adjustment.byBusiness[7].status).toBe('failed');
    expect(store.getState().adjustment.byBusiness[7].error?.status).toBe(403);
  });

  it("adds the server's new row on top of a loaded list and drops a deleted one", async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [adj(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchAdjustments({ businessId: 7 }));
    service.create.mockResolvedValueOnce(adj(2, { type: 'Loss', direction: 'DecreasesProfit', signedAmount: -50 }));
    await store.dispatch(createAdjustment({ businessId: 7, body }));
    expect(store.getState().adjustment.byBusiness[7].items.map(a => a.id)).toEqual([2, 1]);
    expect(store.getState().adjustment.byBusiness[7].total).toBe(2);
    service.remove.mockResolvedValueOnce(undefined);
    await store.dispatch(deleteAdjustment({ businessId: 7, id: 1 }));
    expect(store.getState().adjustment.byBusiness[7].items.map(a => a.id)).toEqual([2]);
    expect(store.getState().adjustment.byBusiness[7].total).toBe(1);
  });

  it('keeps a row when its delete is refused', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [adj(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchAdjustments({ businessId: 7 }));
    service.remove.mockRejectedValueOnce(new ApiError({ message: 'Adjustment not found.', status: 404 }));
    const result = await store.dispatch(deleteAdjustment({ businessId: 7, id: 1 }));
    expect(deleteAdjustment.rejected.match(result)).toBe(true);
    expect(store.getState().adjustment.byBusiness[7].items).toHaveLength(1);
  });

  it('clears everything on sign-out', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [adj(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchAdjustments({ businessId: 7 }));
    await store.dispatch(logout.fulfilled(undefined, 'r'));
    expect(store.getState().adjustment.byBusiness).toEqual({});
  });
});
