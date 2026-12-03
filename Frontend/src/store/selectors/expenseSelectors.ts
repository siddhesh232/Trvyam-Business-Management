import type { RootState } from '../reducers';

export const selectExpenseEntry = (businessId: number) => (s: RootState) => s.expense.byBusiness[businessId];
export const selectExpenseSummary = (businessId: number) => (s: RootState) => s.expense.summaryByBusiness[businessId];
export const selectExpenseById = (businessId: number, id: number) => (s: RootState) => s.expense.byBusiness[businessId]?.items.find(e => e.id === id);
export const selectExpensesByMember = (businessId: number) => (s: RootState) => s.expense.byMemberByBusiness[businessId];
