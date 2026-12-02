import { createSlice } from '@reduxjs/toolkit';
import type { Expense, ExpenseSummary } from '../../types/api';
import { changePassword, logout } from '../actions/authActions';
import { deleteExpense, fetchExpenses, fetchExpenseSummary, saveExpense } from '../actions/expenseActions';
import type { SerializedError } from '../types';
import { sessionExpired } from './authReducer';

export interface ExpenseListEntry {
  items: Expense[];
  total: number;
  page: number;
  status: 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export interface ExpenseState {
  byBusiness: Record<number, ExpenseListEntry>;
  summaryByBusiness: Record<number, ExpenseSummary>;
}

export const initialExpenseState: ExpenseState = { byBusiness: {}, summaryByBusiness: {} };

const emptyEntry = (): ExpenseListEntry => ({ items: [], total: 0, page: 0, status: 'loading', error: null });

const expenseSlice = createSlice({
  name: 'expense',
  initialState: initialExpenseState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchExpenses.pending, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyEntry();
        entry.status = 'loading';
        entry.error = null;
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchExpenses.fulfilled, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyEntry();
        const page = action.payload.page;
        entry.items = page > 1 ? [...entry.items, ...action.payload.items.filter(n => !entry.items.some(o => o.id === n.id))] : action.payload.items;
        entry.total = action.payload.total;
        entry.page = page;
        entry.status = 'succeeded';
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchExpenses.rejected, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyEntry();
        entry.status = 'failed';
        entry.error = action.payload ?? { message: action.error.message ?? '' };
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchExpenseSummary.fulfilled, (state, action) => {
        state.summaryByBusiness[action.payload.businessId] = action.payload;
      })
      .addCase(saveExpense.fulfilled, (state, action) => {
        const saved = action.payload;
        const entry = state.byBusiness[saved.businessId];
        if (!entry) {
          return;
        }
        const index = entry.items.findIndex(e => e.id === saved.id);
        if (index >= 0) {
          entry.items[index] = saved;
        } else {
          entry.items.unshift(saved);
          entry.total += 1;
        }
        delete state.summaryByBusiness[saved.businessId]; // totals changed; refetched on next view
      })
      .addCase(deleteExpense.fulfilled, (state, action) => {
        const { businessId, id } = action.payload;
        const entry = state.byBusiness[businessId];
        if (entry) {
          entry.items = entry.items.filter(e => e.id !== id);
          entry.total = Math.max(0, entry.total - 1);
        }
        delete state.summaryByBusiness[businessId];
      })
      // Never keep one user's data around for the next sign-in.
      .addCase(logout.fulfilled, () => initialExpenseState)
      .addCase(changePassword.fulfilled, () => initialExpenseState)
      .addCase(sessionExpired, () => initialExpenseState);
  },
});

export default expenseSlice.reducer;
