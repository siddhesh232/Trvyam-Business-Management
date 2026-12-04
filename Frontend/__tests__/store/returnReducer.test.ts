import { logout } from '../../src/store/actions/authActions';
import { createReturn, fetchReturns } from '../../src/store/actions/returnActions';
import { returnKey } from '../../src/store/reducers/returnReducer';
import { createAppStore } from '../../src/store/store';
import { returnService } from '../../src/services/returnService';
import type { SalesReturn } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { resetMocks } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/returnService');
const returns = returnService as jest.Mocked<typeof returnService>;
const ret = (id: number, over: Partial<SalesReturn> = {}): SalesReturn => ({ id, salesOrderId: 11, returnDate: '2026-12-02', taxableAmount: 200, gstAmount: 36, totalAmount: 236, reason: null, status: 'Active', createdByName: 'Site Admin', createdAt: '2026-12-02T10:00:00Z', items: [], creditNoteId: null, creditNoteNumber: null, ...over });
const body = { returnDate: '2026-12-02', reason: null, items: [{ salesOrderItemId: 1, quantity: 1 }] };

describe('return slice', () => {
  beforeEach(() => resetMocks(returns));

  it('stores the list per sale', async () => {
    const store = createAppStore();
    returns.list.mockResolvedValueOnce([ret(1)]);
    await store.dispatch(fetchReturns({ businessId: 7, saleId: 11 }));
    expect(store.getState().return.bySale[returnKey(7, 11)].items).toHaveLength(1);
    expect(store.getState().return.bySale[returnKey(7, 12)]).toBeUndefined();
  });

  it('keeps the error of a failed load', async () => {
    const store = createAppStore();
    returns.list.mockRejectedValueOnce(new ApiError({ message: 'Sale not found.', status: 404 }));
    await store.dispatch(fetchReturns({ businessId: 7, saleId: 11 }));
    expect(store.getState().return.bySale[returnKey(7, 11)].status).toBe('failed');
    expect(store.getState().return.bySale[returnKey(7, 11)].error?.message).toBe('Sale not found.');
  });

  it("puts the server's new return first without duplicating it", async () => {
    const store = createAppStore();
    returns.list.mockResolvedValueOnce([ret(1)]);
    await store.dispatch(fetchReturns({ businessId: 7, saleId: 11 }));
    returns.create.mockResolvedValueOnce(ret(2, { creditNoteNumber: 'CN/26-27/0001' }));
    await store.dispatch(createReturn({ businessId: 7, saleId: 11, body }));
    expect(store.getState().return.bySale[returnKey(7, 11)].items.map(r => r.id)).toEqual([2, 1]);
  });

  it('keeps the server message when a return is refused', async () => {
    const store = createAppStore();
    returns.create.mockRejectedValueOnce(new ApiError({ message: "Cannot return 9 of 'P1': only 2 left to return.", status: 422 }));
    const result = await store.dispatch(createReturn({ businessId: 7, saleId: 11, body }));
    expect(createReturn.rejected.match(result)).toBe(true);
    expect((result as { payload?: { message: string } }).payload?.message).toMatch(/only 2 left/);
  });

  it('clears everything on sign-out', async () => {
    const store = createAppStore();
    returns.list.mockResolvedValueOnce([ret(1)]);
    await store.dispatch(fetchReturns({ businessId: 7, saleId: 11 }));
    await store.dispatch(logout.fulfilled(undefined, 'r'));
    expect(store.getState().return.bySale).toEqual({});
  });
});
