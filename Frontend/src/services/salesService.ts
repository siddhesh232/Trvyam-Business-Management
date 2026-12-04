import { apiEndpoints } from '../constants/apiEndpoints';
import type { CreateSaleRequest, PagedResult, PaymentStatus, SalesListItem, SalesOrder, UpdateSaleRequest } from '../types/api';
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
  async create(businessId: number, body: CreateSaleRequest): Promise<SalesOrder> {
    return (await apiClient.post<SalesOrder>(apiEndpoints.sales(businessId), body)).data;
  },
  async update(businessId: number, id: number, body: UpdateSaleRequest): Promise<SalesOrder> {
    return (await apiClient.put<SalesOrder>(apiEndpoints.sale(businessId, id), body)).data;
  },
  async remove(businessId: number, id: number): Promise<void> {
    await apiClient.delete(apiEndpoints.sale(businessId, id));
  },
};
