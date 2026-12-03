import { createSlice } from '@reduxjs/toolkit';
import type { CatalogProduct, Product } from '../../types/api';
import { changePassword, logout } from '../actions/authActions';
import { deleteProduct, fetchCatalog, fetchProducts, saveProduct } from '../actions/productActions';
import type { SerializedError } from '../types';
import { sessionExpired } from './authReducer';

type Status = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface CatalogEntry {
  items: CatalogProduct[];
  total: number;
  page: number;
  status: Exclude<Status, 'idle'>;
  error: SerializedError | null;
}

export interface ProductState {
  items: Product[];
  total: number;
  page: number;
  status: Status;
  error: SerializedError | null;
  catalogByBusiness: Record<number, CatalogEntry>;
}

export const initialProductState: ProductState = { items: [], total: 0, page: 0, status: 'idle', error: null, catalogByBusiness: {} };

const emptyCatalog = (): CatalogEntry => ({ items: [], total: 0, page: 0, status: 'loading', error: null });
const merge = <T extends { id: number }>(current: T[], incoming: T[], page: number): T[] => (page > 1 ? [...current, ...incoming.filter(n => !current.some(o => o.id === n.id))] : incoming);

const productSlice = createSlice({
  name: 'product',
  initialState: initialProductState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchProducts.pending, state => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        const { items, page, total } = action.payload;
        state.items = merge(state.items, items, page);
        state.page = page;
        state.total = total;
        state.status = 'succeeded';
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? { message: action.error.message ?? '' };
      })
      .addCase(saveProduct.fulfilled, (state, action) => {
        const saved = action.payload;
        const index = state.items.findIndex(p => p.id === saved.id);
        if (index >= 0) {
          state.items[index] = saved;
        } else {
          state.items.unshift(saved);
          state.total += 1;
        }
        state.catalogByBusiness = {}; // prices, status or mapping may have changed: members' lists refetch
      })
      .addCase(deleteProduct.fulfilled, (state, action) => {
        state.items = state.items.filter(p => p.id !== action.payload);
        state.total = Math.max(0, state.total - 1);
        state.catalogByBusiness = {};
      })
      .addCase(fetchCatalog.pending, (state, action) => {
        const entry = state.catalogByBusiness[action.meta.arg.businessId] ?? emptyCatalog();
        entry.status = 'loading';
        entry.error = null;
        state.catalogByBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchCatalog.fulfilled, (state, action) => {
        const entry = state.catalogByBusiness[action.meta.arg.businessId] ?? emptyCatalog();
        entry.items = merge(entry.items, action.payload.items, action.payload.page);
        entry.total = action.payload.total;
        entry.page = action.payload.page;
        entry.status = 'succeeded';
        state.catalogByBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchCatalog.rejected, (state, action) => {
        const entry = state.catalogByBusiness[action.meta.arg.businessId] ?? emptyCatalog();
        entry.status = 'failed';
        entry.error = action.payload ?? { message: action.error.message ?? '' };
        state.catalogByBusiness[action.meta.arg.businessId] = entry;
      })
      // Never keep one user's data (cost prices!) around for the next sign-in.
      .addCase(logout.fulfilled, () => initialProductState)
      .addCase(changePassword.fulfilled, () => initialProductState)
      .addCase(sessionExpired, () => initialProductState);
  },
});

export default productSlice.reducer;
