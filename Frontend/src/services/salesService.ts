import { apiEndpoints } from '../constants/apiEndpoints';
import type { PagedResult, PaymentStatus, SalesListItem, SalesOrder } from '../types/api';
import { apiClient } from '../utils/apiClient';
import { compactParams } from '../utils/helpers';

export interface SalesListParams {
  q?: string;
  paymentStatus?: PaymentStatus;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
  sort?: string;
}

export const salesService = {
  async list(businessId: number, params: SalesListParams = {}): Promise<PagedResult<SalesListItem>> {
    return (await apiClient.get<PagedResult<SalesListItem>>(apiEndpoints.sales(businessId), { params: compactParams({ ...params }) })).data;
  },
  async get(businessId: number, id: number): Promise<SalesOrder> {
    return (await apiClient.get<SalesOrder>(apiEndpoints.sale(businessId, id))).data;
  },
};
