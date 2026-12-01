import type { RootState } from '../reducers';

export const selectConsolidated = (s: RootState) => s.dashboard.consolidated;
export const selectDashboardStatus = (s: RootState) => s.dashboard.status;
export const selectDashboardError = (s: RootState) => s.dashboard.error;
export const selectBusinessDashboard = (businessId: number) => (s: RootState) => s.dashboard.byBusiness[businessId];
