import { createAsyncThunk } from '@reduxjs/toolkit';
import { expenseService, ExpenseListParams } from '../../services/expenseService';
import type { Expense, ExpenseBasis, ExpenseByMember, ExpenseSummary, PagedResult, SaveExpenseRequest } from '../../types/api';
import type { SerializedError } from '../types';
import { serializeError } from './serializeError';

type Config = { rejectValue: SerializedError };

export type FetchExpensesArg = ExpenseListParams & { businessId: number };

export const fetchExpenses = createAsyncThunk<PagedResult<Expense>, FetchExpensesArg, Config>('expense/fetchList', async ({ businessId, ...params }, { rejectWithValue }) => {
  try {
    return await expenseService.list(businessId, params);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const fetchExpenseSummary = createAsyncThunk<ExpenseSummary, { businessId: number; from?: string; to?: string }, Config>(
  'expense/fetchSummary',
  async ({ businessId, ...range }, { rejectWithValue }) => {
    try {
      return await expenseService.summary(businessId, range);
    } catch (error) {
      return rejectWithValue(serializeError(error));
    }
  },
);

/** Creates the expense, or updates it when `id` is given. The server recalculates the total and re-checks ownership. */
export const saveExpense = createAsyncThunk<Expense, { businessId: number; id?: number; body: SaveExpenseRequest }, Config>(
  'expense/save',
  async ({ businessId, id, body }, { rejectWithValue }) => {
    try {
      return id === undefined ? await expenseService.create(businessId, body) : await expenseService.update(businessId, id, body);
    } catch (error) {
      return rejectWithValue(serializeError(error));
    }
  },
);

export const deleteExpense = createAsyncThunk<{ businessId: number; id: number }, { businessId: number; id: number }, Config>(
  'expense/delete',
  async ({ businessId, id }, { rejectWithValue }) => {
    try {
      await expenseService.remove(businessId, id);
      return { businessId, id };
    } catch (error) {
      return rejectWithValue(serializeError(error));
    }
  },
);

export const fetchExpensesByMember = createAsyncThunk<ExpenseByMember, { businessId: number; basis?: ExpenseBasis }, Config>('expense/fetchByMember', async ({ businessId, basis }, { rejectWithValue }) => {
  try {
    return await expenseService.byMember(businessId, { basis });
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});
