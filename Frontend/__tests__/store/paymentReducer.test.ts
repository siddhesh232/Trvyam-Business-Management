import { logout } from '../../src/store/actions/authActions';
import { fetchPayments, recordPayment, reversePayment, updatePayment } from '../../src/store/actions/paymentActions';
import { fetchSale, fetchSales } from '../../src/store/actions/salesActions';
import { paymentKey } from '../../src/store/reducers/paymentReducer';
import { saleKey } from '../../src/store/reducers/saleReducer';
import { createAppStore } from '../../src/store/store';
import { paymentService } from '../../src/services/paymentService';
import { salesService } from '../../src/services/salesService';
import type { PaymentHistory, SalesListItem, SalesOrder } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { resetMocks } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/paymentService');
jest.mock('../../src/services/salesService');
const payments = paymentService as jest.Mocked<typeof paymentService>;
const sales = salesService as jest.Mocked<typeof salesService>;

const history = (over: Partial<PaymentHistory> = {}): PaymentHistory => ({ salesOrderId: 11, finalAmount: 1180, totalReceived: 500, outstanding: 680, paymentStatus: 'PartiallyPaid', payments: [], returnedAmount: 0, netAmount: 1180, refundDue: 0, ...over });
const body = { paymentDate: '2026-11-21', amount: 500, paymentMode: 'Cash' as const, transactionReference: null, notes: null };
const row = { id: 11, orderDate: '2026-11-20', customerId: 5, customerName: 'Ravi', customerMobile: '9876543210', finalAmount: 1180, totalReceived: 0, outstanding: 1180, paymentStatus: 'Unpaid', createdBy: 2, createdByName: 'Asha', itemCount: 1 } as SalesListItem;
const order = { id: 11, businessId: 7, finalAmount: 1180, totalReceived: 0, outstanding: 1180, paymentStatus: 'Unpaid', returnedAmount: 0, netAmount: 1180, refundDue: 0, items: [] } as unknown as SalesOrder;

describe('payment slice', () => {
  beforeEach(() => resetMocks(payments, sales));

  it('stores the history per sale', async () => {
    const store = createAppStore();
    payments.history.mockResolvedValueOnce(history());
    await store.dispatch(fetchPayments({ businessId: 7, saleId: 11 }));
    expect(store.getState().payment.bySale[paymentKey(7, 11)].history?.totalReceived).toBe(500);
    expect(store.getState().payment.bySale[paymentKey(7, 12)]).toBeUndefined();
  });

  it.each([
    ['record', () => payments.record.mockResolvedValueOnce(history({ totalReceived: 900, outstanding: 280 })), (s: ReturnType<typeof createAppStore>) => s.dispatch(recordPayment({ businessId: 7, saleId: 11, body }))],
    ['update', () => payments.update.mockResolvedValueOnce(history({ totalReceived: 900, outstanding: 280 })), (s: ReturnType<typeof createAppStore>) => s.dispatch(updatePayment({ businessId: 7, saleId: 11, id: 1, body }))],
    ['reverse', () => payments.reverse.mockResolvedValueOnce(history({ totalReceived: 900, outstanding: 280 })), (s: ReturnType<typeof createAppStore>) => s.dispatch(reversePayment({ businessId: 7, saleId: 11, id: 1, body: { reason: 'Wrong amount' } }))],
  ])('replaces the cached history after %s with what the server returned', async (_name, arrange, act) => {
    const store = createAppStore();
    payments.history.mockResolvedValueOnce(history());
    await store.dispatch(fetchPayments({ businessId: 7, saleId: 11 }));
    arrange();
    await act(store);
    expect(store.getState().payment.bySale[paymentKey(7, 11)].history?.outstanding).toBe(280);
  });

  it('copies the server\'s figures onto the cached sale and its list row, without computing anything', async () => {
    const store = createAppStore();
    sales.list.mockResolvedValueOnce({ items: [row], total: 1, page: 1, pageSize: 20 });
    sales.get.mockResolvedValueOnce(order);
    await store.dispatch(fetchSales({ businessId: 7 }));
    await store.dispatch(fetchSale({ businessId: 7, id: 11 }));
    payments.record.mockResolvedValueOnce(history({ totalReceived: 1180, outstanding: 0, paymentStatus: 'Paid' }));
    await store.dispatch(recordPayment({ businessId: 7, saleId: 11, body }));
    const detail = store.getState().sale.details[saleKey(7, 11)].order!;
    expect([detail.totalReceived, detail.outstanding, detail.paymentStatus]).toEqual([1180, 0, 'Paid']);
    const listed = store.getState().sale.byBusiness[7].items[0];
    expect([listed.totalReceived, listed.outstanding, listed.paymentStatus]).toEqual([1180, 0, 'Paid']);
  });

  it('does nothing to a sale that is not cached', async () => {
    const store = createAppStore();
    payments.record.mockResolvedValueOnce(history());
    await store.dispatch(recordPayment({ businessId: 7, saleId: 11, body }));
    expect(store.getState().sale).toEqual({ byBusiness: {}, details: {} });
  });

  it('keeps the history and records the error when a save is refused', async () => {
    const store = createAppStore();
    payments.history.mockResolvedValueOnce(history());
    await store.dispatch(fetchPayments({ businessId: 7, saleId: 11 }));
    payments.record.mockRejectedValueOnce(new ApiError({ message: 'Payment (900.00) exceeds the outstanding amount (680.00). Overpayments are not allowed.', status: 422 }));
    const result = await store.dispatch(recordPayment({ businessId: 7, saleId: 11, body }));
    expect(recordPayment.rejected.match(result)).toBe(true);
    expect(store.getState().payment.bySale[paymentKey(7, 11)].history?.totalReceived).toBe(500);
  });

  it('keeps an earlier history when a refresh fails', async () => {
    const store = createAppStore();
    payments.history.mockResolvedValueOnce(history());
    await store.dispatch(fetchPayments({ businessId: 7, saleId: 11 }));
    payments.history.mockRejectedValueOnce(new ApiError({ message: 'Server down', status: 500 }));
    await store.dispatch(fetchPayments({ businessId: 7, saleId: 11 }));
    const entry = store.getState().payment.bySale[paymentKey(7, 11)];
    expect(entry.status).toBe('failed');
    expect(entry.history).not.toBeNull();
    expect(entry.error?.message).toBe('Server down');
  });

  it('clears everything on sign-out', async () => {
    const store = createAppStore();
    payments.history.mockResolvedValueOnce(history());
    await store.dispatch(fetchPayments({ businessId: 7, saleId: 11 }));
    store.dispatch({ type: logout.fulfilled.type });
    expect(store.getState().payment.bySale).toEqual({});
  });
});
