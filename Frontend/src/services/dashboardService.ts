import { apiEndpoints } from '../constants/apiEndpoints';
import type { ConsolidatedDashboard } from '../types/api';
import { apiClient } from '../utils/apiClient';
import { compactParams } from '../utils/helpers';

export const dashboardService = {
  async consolidated(range: { from?: string; to?: string } = {}): Promise<ConsolidatedDashboard> {
    return (await apiClient.get<ConsolidatedDashboard>(apiEndpoints.consolidatedDashboard, { params: compactParams({ ...range }) })).data;
  },
};
