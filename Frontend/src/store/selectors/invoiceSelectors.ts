import type { RootState } from '../reducers';
import { invoiceKey } from '../reducers/invoiceReducer';

export const selectInvoiceList = (businessId: number) => (s: RootState) => s.invoice.byBusiness[businessId];
export const selectInvoiceDetail = (businessId: number, id: number) => (s: RootState) => s.invoice.details[invoiceKey(businessId, id)];
