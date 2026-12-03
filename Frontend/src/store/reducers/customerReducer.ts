import { createSlice } from '@reduxjs/toolkit';
import type { Customer } from '../../types/api';
import { changePassword, logout } from '../actions/authActions';
import { fetchAllCustomers, fetchCustomers, resolveCustomer, updateAnyCustomer, updateCustomer } from '../actions/customerActions';
import type { SerializedError } from '../types';
import { sessionExpired } from './authReducer';

export interface CustomerListEntry {
  items: Customer[];
  total: number;
  page: number;
  status: 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export interface CustomerState {
  byBusiness: Record<number, CustomerListEntry>;
  /** Admin-only global list. */
  all: CustomerListEntry | null;
}

export const initialCustomerState: CustomerState = { byBusiness: {}, all: null };

const emptyEntry = (): CustomerListEntry => ({ items: [], total: 0, page: 0, status: 'loading', error: null });

/** The customer record is shared across businesses, so refresh it wherever it is already loaded. */
function refreshEverywhere(state: CustomerState, customer: Customer) {
  [...Object.values(state.byBusiness), ...(state.all ? [state.all] : [])].forEach(entry => {
    const index = entry.items.findIndex(c => c.id === customer.id);
    if (index >= 0) {
      entry.items[index] = customer;
    }
  });
}

const customerSlice = createSlice({
  name: 'customer',
  initialState: initialCustomerState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchCustomers.pending, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyEntry();
        entry.status = 'loading';
        entry.error = null;
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchCustomers.fulfilled, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyEntry();
        const { items, page, total } = action.payload;
        entry.items = page > 1 ? [...entry.items, ...items.filter(n => !entry.items.some(o => o.id === n.id))] : items;
        entry.total = total;
        entry.page = page;
        entry.status = 'succeeded';
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchCustomers.rejected, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyEntry();
        entry.status = 'failed';
        entry.error = action.payload ?? { message: action.error.message ?? '' };
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(resolveCustomer.fulfilled, (state, action) => {
        const entry = state.byBusiness[action.payload.businessId];
        if (!entry) {
          return;
        }
        const { customer, newlyLinked } = action.payload;
        const index = entry.items.findIndex(c => c.id === customer.id);
        if (index >= 0) {
          entry.items[index] = customer;
        } else if (newlyLinked) {
          entry.items.unshift(customer);
          entry.total += 1;
        }
      })
      .addCase(updateCustomer.fulfilled, (state, action) => refreshEverywhere(state, action.payload.customer))
      .addCase(updateAnyCustomer.fulfilled, (state, action) => refreshEverywhere(state, action.payload))
      .addCase(fetchAllCustomers.pending, state => {
        const entry = state.all ?? emptyEntry();
        entry.status = 'loading';
        entry.error = null;
        state.all = entry;
      })
      .addCase(fetchAllCustomers.fulfilled, (state, action) => {
        const entry = state.all ?? emptyEntry();
        const { items, page, total } = action.payload;
        entry.items = page > 1 ? [...entry.items, ...items.filter(n => !entry.items.some(o => o.id === n.id))] : items;
        entry.total = total;
        entry.page = page;
        entry.status = 'succeeded';
        state.all = entry;
      })
      .addCase(fetchAllCustomers.rejected, (state, action) => {
        const entry = state.all ?? emptyEntry();
        entry.status = 'failed';
        entry.error = action.payload ?? { message: action.error.message ?? '' };
        state.all = entry;
      })
      // Never keep one user's data around for the next sign-in.
      .addCase(logout.fulfilled, () => initialCustomerState)
      .addCase(changePassword.fulfilled, () => initialCustomerState)
      .addCase(sessionExpired, () => initialCustomerState);
  },
});

export default customerSlice.reducer;
