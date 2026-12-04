import { createSlice } from '@reduxjs/toolkit';
import type { SalesListItem, SalesOrder } from '../../types/api';
import { changePassword, logout } from '../actions/authActions';
import { cancelInvoice, issueInvoice } from '../actions/invoiceActions';
import { fetchPayments, recordPayment, reversePayment, updatePayment } from '../actions/paymentActions';
import { createSale, deleteSale, fetchSale, fetchSales, updateSale } from '../actions/salesActions';
import type { SerializedError } from '../types';
import { sessionExpired } from './authReducer';

export interface SaleListEntry {
  items: SalesListItem[];
  total: number;
  page: number;
  status: 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export interface SaleDetailEntry {
  order: SalesOrder | null;
  status: 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export interface SaleState {
  byBusiness: Record<number, SaleListEntry>;
  /** Keyed by `${businessId}:${saleId}`. */
  details: Record<string, SaleDetailEntry>;
}

export const initialSaleState: SaleState = { byBusiness: {}, details: {} };

export const saleKey = (businessId: number, id: number) => `${businessId}:${id}`;
const emptyList = (): SaleListEntry => ({ items: [], total: 0, page: 0, status: 'loading', error: null });

function saved(state: SaleState, order: SalesOrder) {
  state.details[saleKey(order.businessId, order.id)] = { order, status: 'succeeded', error: null };
}

const saleSlice = createSlice({
  name: 'sale',
  initialState: initialSaleState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchSales.pending, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyList();
        entry.status = 'loading';
        entry.error = null;
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchSales.fulfilled, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyList();
        const { items, page, total } = action.payload;
        entry.items = page > 1 ? [...entry.items, ...items.filter(n => !entry.items.some(o => o.id === n.id))] : items;
        entry.total = total;
        entry.page = page;
        entry.status = 'succeeded';
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchSales.rejected, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyList();
        entry.status = 'failed';
        entry.error = action.payload ?? { message: action.error.message ?? '' };
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchSale.pending, (state, action) => {
        const key = saleKey(action.meta.arg.businessId, action.meta.arg.id);
        const entry = state.details[key] ?? { order: null, status: 'loading', error: null };
        entry.status = 'loading';
        entry.error = null;
        state.details[key] = entry;
      })
      .addCase(fetchSale.fulfilled, (state, action) => {
        state.details[saleKey(action.meta.arg.businessId, action.meta.arg.id)] = { order: action.payload, status: 'succeeded', error: null };
      })
      .addCase(fetchSale.rejected, (state, action) => {
        const key = saleKey(action.meta.arg.businessId, action.meta.arg.id);
        const entry = state.details[key] ?? { order: null, status: 'failed', error: null };
        entry.status = 'failed';
        entry.error = action.payload ?? { message: action.error.message ?? '' };
        state.details[key] = entry;
      })
      // A saved sale changes the list order, totals and payment status: show the saved order now; the list refetches when it regains focus.
      .addCase(createSale.fulfilled, (state, action) => saved(state, action.payload))
      .addCase(updateSale.fulfilled, (state, action) => saved(state, action.payload))
      .addCase(deleteSale.fulfilled, (state, action) => {
        const { businessId, id } = action.payload;
        delete state.details[saleKey(businessId, id)];
        const entry = state.byBusiness[businessId];
        if (entry && entry.items.some(s => s.id === id)) {
          entry.items = entry.items.filter(s => s.id !== id);
          entry.total = Math.max(0, entry.total - 1);
        }
      })
      // Issuing an invoice locks the sale; cancelling frees it again. The detail screen refetches on focus for the server's canEdit/canDelete.
      .addCase(issueInvoice.fulfilled, (state, action) => {
        const order = state.details[saleKey(action.payload.businessId, action.payload.salesOrderId)]?.order;
        if (order) {
          order.invoiceId = action.payload.id;
          order.canEdit = false;
          order.canDelete = false;
        }
      })
      .addCase(cancelInvoice.fulfilled, (state, action) => {
        const order = state.details[saleKey(action.payload.businessId, action.payload.salesOrderId)]?.order;
        if (order && order.invoiceId === action.payload.id) {
          order.invoiceId = null;
        }
      })
      // Never keep one user's data around for the next sign-in.
      .addCase(logout.fulfilled, () => initialSaleState)
      .addCase(changePassword.fulfilled, () => initialSaleState)
      .addCase(sessionExpired, () => initialSaleState)
      // A payment changes what the sale shows as received/outstanding: copy the server's figures onto the cached sale.
      .addMatcher(
        action => [fetchPayments.fulfilled.type, recordPayment.fulfilled.type, updatePayment.fulfilled.type, reversePayment.fulfilled.type].includes(action.type),
        (state, action: ReturnType<typeof fetchPayments.fulfilled>) => {
          const { businessId, saleId, history } = action.payload;
          const order = state.details[saleKey(businessId, saleId)]?.order;
          if (order) {
            order.totalReceived = history.totalReceived;
            order.outstanding = history.outstanding;
            order.paymentStatus = history.paymentStatus;
            order.returnedAmount = history.returnedAmount;
            order.netAmount = history.netAmount;
            order.refundDue = history.refundDue;
          }
          const row = state.byBusiness[businessId]?.items.find(r => r.id === saleId);
          if (row) {
            row.totalReceived = history.totalReceived;
            row.outstanding = history.outstanding;
            row.paymentStatus = history.paymentStatus;
          }
        },
      );
  },
});

export default saleSlice.reducer;
