import { apiEndpoints } from '../constants/apiEndpoints';
import type { BusinessDashboard, ConsolidatedDashboard, DateRange } from '../types/api';
import { apiClient } from '../utils/apiClient';
import { compactParams } from '../utils/helpers';

export const dashboardService = {
  async business(businessId: number, range: DateRange = {}): Promise<BusinessDashboard> {
    return (await apiClient.get<BusinessDashboard>(apiEndpoints.dashboard(businessId), { params: compactParams({ ...range }) })).data;
  },
  async consolidated(range: { from?: string; to?: string } = {}): Promise<ConsolidatedDashboard> {
    return (await apiClient.get<ConsolidatedDashboard>(apiEndpoints.consolidatedDashboard, { params: compactParams({ ...range }) })).data;
  },
};
