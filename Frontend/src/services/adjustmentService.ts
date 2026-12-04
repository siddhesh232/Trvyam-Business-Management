import { apiEndpoints } from '../constants/apiEndpoints';
import type { Adjustment, CreateAdjustmentRequest, PagedResult } from '../types/api';
import { apiClient } from '../utils/apiClient';
import { compactParams } from '../utils/helpers';

export interface AdjustmentListParams {
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

/** Admin only on the server. */
export const adjustmentService = {
  async list(businessId: number, params: AdjustmentListParams = {}): Promise<PagedResult<Adjustment>> {
    return (await apiClient.get<PagedResult<Adjustment>>(apiEndpoints.adjustments(businessId), { params: compactParams({ ...params }) })).data;
  },
  async create(businessId: number, body: CreateAdjustmentRequest): Promise<Adjustment> {
    return (await apiClient.post<Adjustment>(apiEndpoints.adjustments(businessId), body)).data;
  },
  async remove(businessId: number, id: number): Promise<void> {
    await apiClient.delete(apiEndpoints.adjustment(businessId, id));
  },
};
