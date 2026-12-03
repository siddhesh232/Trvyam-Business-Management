import type { RootState } from '../reducers';

export const selectCustomerEntry = (businessId: number) => (s: RootState) => s.customer.byBusiness[businessId];
export const selectCustomerById = (businessId: number, id: number) => (s: RootState) => s.customer.byBusiness[businessId]?.items.find(c => c.id === id);
export const selectAllCustomers = (s: RootState) => s.customer.all;
export const selectAnyCustomerById = (id: number) => (s: RootState) => s.customer.all?.items.find(c => c.id === id);
