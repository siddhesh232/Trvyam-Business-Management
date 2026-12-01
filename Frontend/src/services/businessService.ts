import { apiEndpoints } from '../constants/apiEndpoints';
import type { BusinessDetail, BusinessListItem, MyPermissions, PagedResult } from '../types/api';
import { apiClient } from '../utils/apiClient';
import { compactParams } from '../utils/helpers';

export interface BusinessListParams {
  q?: string;
  page?: number;
  pageSize?: number;
}

export const businessService = {
  async list(params: BusinessListParams = {}): Promise<PagedResult<BusinessListItem>> {
    return (await apiClient.get<PagedResult<BusinessListItem>>(apiEndpoints.businesses, { params: compactParams({ ...params }) })).data;
  },
  async get(businessId: number): Promise<BusinessDetail> {
    return (await apiClient.get<BusinessDetail>(apiEndpoints.business(businessId))).data;
  },
  async myPermissions(businessId: number): Promise<MyPermissions> {
    return (await apiClient.get<MyPermissions>(apiEndpoints.myPermissions(businessId))).data;
  },
};
