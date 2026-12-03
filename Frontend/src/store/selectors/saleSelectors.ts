import type { RootState } from '../reducers';
import { saleKey } from '../reducers/saleReducer';

export const selectSaleList = (businessId: number) => (s: RootState) => s.sale.byBusiness[businessId];
export const selectSaleDetail = (businessId: number, id: number) => (s: RootState) => s.sale.details[saleKey(businessId, id)];
