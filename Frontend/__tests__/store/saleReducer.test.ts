import { logout } from '../../src/store/actions/authActions';
import { createSale, deleteSale, fetchSale, fetchSales, updateSale } from '../../src/store/actions/salesActions';
import { saleKey } from '../../src/store/reducers/saleReducer';
import { createAppStore } from '../../src/store/store';
import { salesService } from '../../src/services/salesService';
import type { SalesListItem, SalesOrder } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { resetMocks } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/salesService');
const service = salesService as jest.Mocked<typeof salesService>;
const row = (id: number): SalesListItem => ({ id, orderDate: '2026-11-20', customerId: 5, customerName: `C${id}`, customerMobile: '9876543210', finalAmount: 118, totalReceived: 0, outstanding: 118, paymentStatus: 'Unpaid', createdBy: 2, createdByName: 'Asha', itemCount: 1 });
const order = (id: number): SalesOrder => ({
  id, businessId: 7, orderDate: '2026-11-20', customer: { id: 5, name: 'Ravi', mobile: '9876543210' }, subtotal: 100, discountAmount: 0, taxableAmount: 100, gstAmount: 18, finalAmount: 118,
  placeOfSupplyState: '27', totalReceived: 0, outstanding: 118, paymentStatus: 'Unpaid', invoiceId: null, createdBy: 2, createdByName: 'Asha', createdAt: '2026-11-20T10:00:00Z',
  items: [], canEdit: true, canDelete: true, returnedAmount: 0, netAmount: 118, refundDue: 0,
});

describe('sale slice', () => {
  beforeEach(() => resetMocks(service));

  it('pages and de-duplicates per business', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [row(1), row(2)], total: 3, page: 1, pageSize: 2 });
    await store.dispatch(fetchSales({ businessId: 7, page: 1 }));
    service.list.mockResolvedValueOnce({ items: [row(2), row(3)], total: 3, page: 2, pageSize: 2 });
    await store.dispatch(fetchSales({ businessId: 7, page: 2 }));
    service.list.mockResolvedValueOnce({ items: [row(9)], total: 1, page: 1, pageSize: 2 });
    await store.dispatch(fetchSales({ businessId: 8 }));
    expect(store.getState().sale.byBusiness[7].items.map(s => s.id)).toEqual([1, 2, 3]);
    expect(store.getState().sale.byBusiness[8].items.map(s => s.id)).toEqual([9]);
  });

  it('replaces the list when page 1 is fetched again (new filter)', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [row(1), row(2)], total: 2, page: 1, pageSize: 20 });
    await store.dispatch(fetchSales({ businessId: 7 }));
    service.list.mockResolvedValueOnce({ items: [row(2)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchSales({ businessId: 7, paymentStatus: 'Unpaid' }));
    expect(store.getState().sale.byBusiness[7].items.map(s => s.id)).toEqual([2]);
    expect(service.list).toHaveBeenLastCalledWith(7, { paymentStatus: 'Unpaid' });
  });

  it('keeps already loaded rows when a refresh fails, and records the error', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [row(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchSales({ businessId: 7 }));
    service.list.mockRejectedValueOnce(new ApiError({ message: 'Server down', status: 500 }));
    await store.dispatch(fetchSales({ businessId: 7 }));
    const entry = store.getState().sale.byBusiness[7];
    expect(entry.status).toBe('failed');
    expect(entry.items).toHaveLength(1);
    expect(entry.error?.message).toBe('Server down');
  });

  it('stores one order per business and id, and keeps the order when a reload fails', async () => {
    const store = createAppStore();
    service.get.mockResolvedValueOnce(order(4));
    await store.dispatch(fetchSale({ businessId: 7, id: 4 }));
    expect(store.getState().sale.details[saleKey(7, 4)].order?.finalAmount).toBe(118);
    expect(store.getState().sale.details[saleKey(8, 4)]).toBeUndefined();
    service.get.mockRejectedValueOnce(new ApiError({ message: 'Gone', status: 404 }));
    await store.dispatch(fetchSale({ businessId: 7, id: 4 }));
    const entry = store.getState().sale.details[saleKey(7, 4)];
    expect(entry.status).toBe('failed');
    expect(entry.order?.id).toBe(4);
    expect(entry.error?.status).toBe(404);
  });

  it('clears everything on sign-out', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [row(1)], total: 1, page: 1, pageSize: 20 });
    service.get.mockResolvedValueOnce(order(1));
    await store.dispatch(fetchSales({ businessId: 7 }));
    await store.dispatch(fetchSale({ businessId: 7, id: 1 }));
    store.dispatch({ type: logout.fulfilled.type });
    expect(store.getState().sale).toEqual({ byBusiness: {}, details: {} });
  });

  it('stores a created or updated order as the detail and leaves the list for the next refetch', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [row(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchSales({ businessId: 7 }));
    service.create.mockResolvedValueOnce(order(2));
    await store.dispatch(createSale({ businessId: 7, body: { customerId: 5, orderDate: '2026-11-20', orderDiscount: 0, items: [] } }));
    expect(store.getState().sale.details[saleKey(7, 2)].order?.id).toBe(2);
    expect(store.getState().sale.byBusiness[7].items.map(s => s.id)).toEqual([1]);

    service.update.mockResolvedValueOnce({ ...order(2), finalAmount: 500 });
    await store.dispatch(updateSale({ businessId: 7, id: 2, body: { orderDate: '2026-11-20', orderDiscount: 0, items: [] } }));
    expect(store.getState().sale.details[saleKey(7, 2)].order?.finalAmount).toBe(500);
  });

  it('keeps the error and nothing else when a save is refused', async () => {
    const store = createAppStore();
    service.create.mockRejectedValueOnce(new ApiError({ message: 'Add at least one product.', status: 422 }));
    const result = await store.dispatch(createSale({ businessId: 7, body: { customerId: 5, orderDate: '2026-11-20', orderDiscount: 0, items: [] } }));
    expect(createSale.rejected.match(result)).toBe(true);
    expect(store.getState().sale.details).toEqual({});
  });

  it('removes a deleted sale from the list and the detail cache', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [row(1), row(2)], total: 2, page: 1, pageSize: 20 });
    service.get.mockResolvedValueOnce(order(1));
    await store.dispatch(fetchSales({ businessId: 7 }));
    await store.dispatch(fetchSale({ businessId: 7, id: 1 }));
    service.remove.mockResolvedValueOnce(undefined);
    await store.dispatch(deleteSale({ businessId: 7, id: 1 }));
    expect(store.getState().sale.byBusiness[7].items.map(s => s.id)).toEqual([2]);
    expect(store.getState().sale.byBusiness[7].total).toBe(1);
    expect(store.getState().sale.details[saleKey(7, 1)]).toBeUndefined();
  });

  it('keeps the sale when a delete is refused', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [row(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchSales({ businessId: 7 }));
    service.remove.mockRejectedValueOnce(new ApiError({ message: 'This sale has payments.', status: 409 }));
    const result = await store.dispatch(deleteSale({ businessId: 7, id: 1 }));
    expect(deleteSale.rejected.match(result)).toBe(true);
    expect(store.getState().sale.byBusiness[7].items).toHaveLength(1);
  });
});
