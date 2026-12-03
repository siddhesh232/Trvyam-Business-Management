import { apiEndpoints } from '../constants/apiEndpoints';
import type { Expense, ExpenseBasis, ExpenseByMember, ExpenseSummary, PagedResult, SaveExpenseRequest } from '../types/api';
import { apiClient } from '../utils/apiClient';
import { compactParams } from '../utils/helpers';

export interface ExpenseListParams {
  page?: number;
  pageSize?: number;
  from?: string;
  to?: string;
  q?: string;
}

export const expenseService = {
  async list(businessId: number, params: ExpenseListParams = {}): Promise<PagedResult<Expense>> {
    return (await apiClient.get<PagedResult<Expense>>(apiEndpoints.expenses(businessId), { params: compactParams({ ...params }) })).data;
  },
  async create(businessId: number, body: SaveExpenseRequest): Promise<Expense> {
    return (await apiClient.post<Expense>(apiEndpoints.expenses(businessId), body)).data;
  },
  async update(businessId: number, id: number, body: SaveExpenseRequest): Promise<Expense> {
    return (await apiClient.put<Expense>(apiEndpoints.expense(businessId, id), body)).data;
  },
  async remove(businessId: number, id: number): Promise<void> {
    await apiClient.delete(apiEndpoints.expense(businessId, id));
  },
  async summary(businessId: number, range: { from?: string; to?: string } = {}): Promise<ExpenseSummary> {
    return (await apiClient.get<ExpenseSummary>(apiEndpoints.expenseSummary(businessId), { params: compactParams({ ...range }) })).data;
  },
  /** Totals per member. `basis` picks who the amount is grouped by: the purchaser or the person who entered the record. */
  async byMember(businessId: number, params: { basis?: ExpenseBasis; from?: string; to?: string } = {}): Promise<ExpenseByMember> {
    return (await apiClient.get<ExpenseByMember>(apiEndpoints.expensesByMember(businessId), { params: compactParams({ ...params }) })).data;
  },
};
