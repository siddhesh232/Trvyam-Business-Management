import type { RootState } from '../reducers';
import { returnKey } from '../reducers/returnReducer';

export const selectReturnEntry = (businessId: number, saleId: number) => (s: RootState) => s.return.bySale[returnKey(businessId, saleId)];
