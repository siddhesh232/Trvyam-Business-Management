import { logout } from '../../src/store/actions/authActions';
import { cancelInvoice, fetchInvoice, fetchInvoices, issueInvoice } from '../../src/store/actions/invoiceActions';
import { fetchSale } from '../../src/store/actions/salesActions';
import { invoiceKey } from '../../src/store/reducers/invoiceReducer';
import { saleKey } from '../../src/store/reducers/saleReducer';
import { createAppStore } from '../../src/store/store';
import { invoiceService } from '../../src/services/invoiceService';
import { salesService } from '../../src/services/salesService';
import type { Invoice, InvoiceListItem, SalesOrder } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { resetMocks } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/invoiceService');
jest.mock('../../src/services/salesService');
const invoices = invoiceService as jest.Mocked<typeof invoiceService>;
const sales = salesService as jest.Mocked<typeof salesService>;

const row = (id: number, over: Partial<InvoiceListItem> = {}): InvoiceListItem => ({ id, invoiceNumber: `INV/26-27/${id}`, invoiceDate: '2026-12-01', docType: 'TaxInvoice', status: 'Issued', salesOrderId: 11, customerName: 'Ravi', grandTotal: 1180, ...over });
const invoice = (over: Partial<Invoice> = {}): Invoice => ({ id: 3, businessId: 7, docType: 'TaxInvoice', invoiceNumber: 'INV/26-27/0003', invoiceDate: '2026-12-01', financialYear: '2026-27', status: 'Issued', isInterState: false, taxableAmount: 1000, cgst: 90, sgst: 90, igst: 0, grandTotal: 1180, salesOrderId: 11, originalInvoiceId: null, cancelReason: null, issuedAt: '2026-12-01T10:00:00Z', issuedByName: 'Site Admin', snapshot: {} as never, ...over });
const order = { id: 11, businessId: 7, invoiceId: null, canEdit: true, canDelete: true, items: [] } as unknown as SalesOrder;

describe('invoice slice', () => {
  beforeEach(() => resetMocks(invoices, sales));

  it('stores the first page, appends later pages without duplicates', async () => {
    const store = createAppStore();
    invoices.list.mockResolvedValueOnce({ items: [row(1), row(2)], total: 3, page: 1, pageSize: 2 });
    await store.dispatch(fetchInvoices({ businessId: 7, page: 1, pageSize: 2 }));
    invoices.list.mockResolvedValueOnce({ items: [row(2), row(3)], total: 3, page: 2, pageSize: 2 });
    await store.dispatch(fetchInvoices({ businessId: 7, page: 2, pageSize: 2 }));
    const entry = store.getState().invoice.byBusiness[7];
    expect(entry.items.map(i => i.id)).toEqual([1, 2, 3]);
    expect(entry.status).toBe('succeeded');
  });

  it('keeps a failed list load as an error', async () => {
    const store = createAppStore();
    invoices.list.mockRejectedValueOnce(new ApiError({ message: 'Boom', status: 500 }));
    await store.dispatch(fetchInvoices({ businessId: 7 }));
    expect(store.getState().invoice.byBusiness[7].status).toBe('failed');
    expect(store.getState().invoice.byBusiness[7].error?.message).toBe('Boom');
  });

  it('caches one invoice per business and id', async () => {
    const store = createAppStore();
    invoices.get.mockResolvedValueOnce(invoice());
    await store.dispatch(fetchInvoice({ businessId: 7, id: 3 }));
    expect(store.getState().invoice.details[invoiceKey(7, 3)].invoice?.invoiceNumber).toBe('INV/26-27/0003');
    expect(store.getState().invoice.details[invoiceKey(8, 3)]).toBeUndefined();
  });

  it('shows the server status on a loaded list row after a cancel', async () => {
    const store = createAppStore();
    invoices.list.mockResolvedValueOnce({ items: [row(3)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchInvoices({ businessId: 7 }));
    invoices.cancel.mockResolvedValueOnce(invoice({ status: 'Cancelled', cancelReason: 'Wrong GSTIN' }));
    await store.dispatch(cancelInvoice({ businessId: 7, id: 3, body: { reason: 'Wrong GSTIN' } }));
    expect(store.getState().invoice.byBusiness[7].items[0].status).toBe('Cancelled');
    expect(store.getState().invoice.details[invoiceKey(7, 3)].invoice?.cancelReason).toBe('Wrong GSTIN');
  });

  it('locks the cached sale when an invoice is issued, and frees the link when it is cancelled', async () => {
    const store = createAppStore();
    sales.get.mockResolvedValueOnce(order);
    await store.dispatch(fetchSale({ businessId: 7, id: 11 }));
    invoices.issue.mockResolvedValueOnce(invoice());
    await store.dispatch(issueInvoice({ businessId: 7, saleId: 11 }));
    const locked = store.getState().sale.details[saleKey(7, 11)].order;
    expect(locked?.invoiceId).toBe(3);
    expect(locked?.canEdit).toBe(false);
    expect(locked?.canDelete).toBe(false);
    invoices.cancel.mockResolvedValueOnce(invoice({ status: 'Cancelled' }));
    await store.dispatch(cancelInvoice({ businessId: 7, id: 3, body: { reason: 'x' } }));
    expect(store.getState().sale.details[saleKey(7, 11)].order?.invoiceId).toBeNull();
  });

  it('keeps the server refusal when issuing fails', async () => {
    const store = createAppStore();
    invoices.issue.mockRejectedValueOnce(new ApiError({ message: 'An invoice has already been issued for this sale.', status: 409 }));
    const result = await store.dispatch(issueInvoice({ businessId: 7, saleId: 11 }));
    expect(issueInvoice.rejected.match(result)).toBe(true);
    expect((result as { payload?: { message: string } }).payload?.message).toMatch(/already been issued/);
  });

  it('clears everything on sign-out', async () => {
    const store = createAppStore();
    invoices.get.mockResolvedValueOnce(invoice());
    await store.dispatch(fetchInvoice({ businessId: 7, id: 3 }));
    await store.dispatch(logout.fulfilled(undefined, 'r'));
    expect(store.getState().invoice.details).toEqual({});
  });
});
