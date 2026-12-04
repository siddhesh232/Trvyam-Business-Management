import { apiEndpoints } from '../constants/apiEndpoints';
import type { CreateReturnRequest, SalesReturn } from '../types/api';
import { apiClient } from '../utils/apiClient';

export const returnService = {
  async list(businessId: number, saleId: number): Promise<SalesReturn[]> {
    return (await apiClient.get<SalesReturn[]>(apiEndpoints.saleReturns(businessId, saleId))).data;
  },
  /** Admin only. The server checks what is left to return, prices the return and issues a credit note when the sale is invoiced. */
  async create(businessId: number, saleId: number, body: CreateReturnRequest): Promise<SalesReturn> {
    return (await apiClient.post<SalesReturn>(apiEndpoints.saleReturns(businessId, saleId), body)).data;
  },
};
