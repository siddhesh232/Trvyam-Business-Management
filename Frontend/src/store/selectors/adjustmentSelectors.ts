import type { RootState } from '../reducers';

export const selectAdjustmentList = (businessId: number) => (s: RootState) => s.adjustment.byBusiness[businessId];
