import { createSlice } from '@reduxjs/toolkit';
import type { Invoice, InvoiceListItem } from '../../types/api';
import { changePassword, logout } from '../actions/authActions';
import { cancelInvoice, fetchInvoice, fetchInvoices, issueInvoice } from '../actions/invoiceActions';
import type { SerializedError } from '../types';
import { sessionExpired } from './authReducer';

export interface InvoiceListEntry {
  items: InvoiceListItem[];
  total: number;
  page: number;
  status: 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export interface InvoiceDetailEntry {
  invoice: Invoice | null;
  status: 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export interface InvoiceState {
  byBusiness: Record<number, InvoiceListEntry>;
  /** Keyed by `${businessId}:${invoiceId}`. */
  details: Record<string, InvoiceDetailEntry>;
}

export const initialInvoiceState: InvoiceState = { byBusiness: {}, details: {} };
export const invoiceKey = (businessId: number, id: number) => `${businessId}:${id}`;
const emptyList = (): InvoiceListEntry => ({ items: [], total: 0, page: 0, status: 'loading', error: null });

function saved(state: InvoiceState, invoice: Invoice) {
  state.details[invoiceKey(invoice.businessId, invoice.id)] = { invoice, status: 'succeeded', error: null };
  // Keep a loaded list row in step with the server's status; a new invoice shows up when the list refetches on focus.
  const row = state.byBusiness[invoice.businessId]?.items.find(r => r.id === invoice.id);
  if (row) {
    row.status = invoice.status;
  }
}

const invoiceSlice = createSlice({
  name: 'invoice',
  initialState: initialInvoiceState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchInvoices.pending, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyList();
        entry.status = 'loading';
        entry.error = null;
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchInvoices.fulfilled, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyList();
        const { items, page, total } = action.payload;
        entry.items = page > 1 ? [...entry.items, ...items.filter(n => !entry.items.some(o => o.id === n.id))] : items;
        entry.total = total;
        entry.page = page;
        entry.status = 'succeeded';
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchInvoices.rejected, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyList();
        entry.status = 'failed';
        entry.error = action.payload ?? { message: action.error.message ?? '' };
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchInvoice.pending, (state, action) => {
        const key = invoiceKey(action.meta.arg.businessId, action.meta.arg.id);
        const entry = state.details[key] ?? { invoice: null, status: 'loading', error: null };
        entry.status = 'loading';
        entry.error = null;
        state.details[key] = entry;
      })
      .addCase(fetchInvoice.fulfilled, (state, action) => saved(state, action.payload))
      .addCase(fetchInvoice.rejected, (state, action) => {
        const key = invoiceKey(action.meta.arg.businessId, action.meta.arg.id);
        const entry = state.details[key] ?? { invoice: null, status: 'failed', error: null };
        entry.status = 'failed';
        entry.error = action.payload ?? { message: action.error.message ?? '' };
        state.details[key] = entry;
      })
      .addCase(issueInvoice.fulfilled, (state, action) => saved(state, action.payload))
      .addCase(cancelInvoice.fulfilled, (state, action) => saved(state, action.payload))
      // Never keep one user's data around for the next sign-in.
      .addCase(logout.fulfilled, () => initialInvoiceState)
      .addCase(changePassword.fulfilled, () => initialInvoiceState)
      .addCase(sessionExpired, () => initialInvoiceState);
  },
});

export default invoiceSlice.reducer;
