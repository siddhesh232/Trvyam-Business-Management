import { deleteExpense, fetchExpenses, saveExpense } from '../../src/store/actions/expenseActions';
import { logout } from '../../src/store/actions/authActions';
import { createAppStore } from '../../src/store/store';
import { expenseService } from '../../src/services/expenseService';
import type { Expense } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { resetMocks } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/expenseService');
const service = expenseService as jest.Mocked<typeof expenseService>;

const make = (id: number, name = `Item ${id}`): Expense => ({
  id, businessId: 7, expenseDate: '2026-11-22', name, quantity: 1, unitPrice: 100, totalAmount: 100, inputGstAmount: 0, isInputGstEligible: false,
  purchasedByUserId: 2, purchasedByName: 'Asha', createdByUserId: 2, createdByName: 'Asha', createdAt: '2026-11-22T00:00:00Z', canEdit: true, canDelete: true,
});

describe('expense slice', () => {
  beforeEach(() => resetMocks(service));

  it('loads page 1, then appends page 2 without duplicating rows', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [make(1), make(2)], total: 3, page: 1, pageSize: 2 });
    await store.dispatch(fetchExpenses({ businessId: 7, page: 1, pageSize: 2 }));
    service.list.mockResolvedValueOnce({ items: [make(2), make(3)], total: 3, page: 2, pageSize: 2 });
    await store.dispatch(fetchExpenses({ businessId: 7, page: 2, pageSize: 2 }));

    const entry = store.getState().expense.byBusiness[7];
    expect(entry.items.map(e => e.id)).toEqual([1, 2, 3]);
    expect(entry.page).toBe(2);
    expect(entry.status).toBe('succeeded');
  });

  it('keeps already loaded rows when a refresh fails and records the error', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [make(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchExpenses({ businessId: 7 }));
    service.list.mockRejectedValueOnce(new ApiError({ message: 'Offline', isNetworkError: true }));
    await store.dispatch(fetchExpenses({ businessId: 7 }));

    const entry = store.getState().expense.byBusiness[7];
    expect(entry.status).toBe('failed');
    expect(entry.error?.isNetworkError).toBe(true);
    expect(entry.items).toHaveLength(1);
  });

  it('prepends a created expense, replaces an edited one and removes a deleted one', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [make(1), make(2)], total: 2, page: 1, pageSize: 20 });
    await store.dispatch(fetchExpenses({ businessId: 7 }));

    service.create.mockResolvedValueOnce(make(3, 'New'));
    await store.dispatch(saveExpense({ businessId: 7, body: { expenseDate: '2026-11-22', name: 'New', quantity: 1, unitPrice: 100, inputGstAmount: 0, isInputGstEligible: false } }));
    expect(store.getState().expense.byBusiness[7].items.map(e => e.id)).toEqual([3, 1, 2]);
    expect(store.getState().expense.byBusiness[7].total).toBe(3);

    service.update.mockResolvedValueOnce(make(1, 'Renamed'));
    await store.dispatch(saveExpense({ businessId: 7, id: 1, body: { expenseDate: '2026-11-22', name: 'Renamed', quantity: 1, unitPrice: 100, inputGstAmount: 0, isInputGstEligible: false } }));
    expect(store.getState().expense.byBusiness[7].items.find(e => e.id === 1)?.name).toBe('Renamed');
    expect(store.getState().expense.byBusiness[7].total).toBe(3);

    service.remove.mockResolvedValueOnce();
    await store.dispatch(deleteExpense({ businessId: 7, id: 2 }));
    expect(store.getState().expense.byBusiness[7].items.map(e => e.id)).toEqual([3, 1]);
    expect(store.getState().expense.byBusiness[7].total).toBe(2);
  });

  it('exposes server field errors when a save is rejected', async () => {
    const store = createAppStore();
    service.create.mockRejectedValueOnce(new ApiError({ message: 'Validation failed', status: 400, fieldErrors: { UnitPrice: ['Too many decimals'] } }));
    const result = await store.dispatch(saveExpense({ businessId: 7, body: { expenseDate: '2026-11-22', name: 'x', quantity: 1, unitPrice: 1, inputGstAmount: 0, isInputGstEligible: false } }));
    expect(saveExpense.rejected.match(result)).toBe(true);
    expect(result.payload).toMatchObject({ status: 400, fieldErrors: { UnitPrice: ['Too many decimals'] } });
  });

  it('forgets all expense data on sign-out', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [make(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchExpenses({ businessId: 7 }));
    store.dispatch({ type: logout.fulfilled.type });
    expect(store.getState().expense.byBusiness).toEqual({});
  });
});
