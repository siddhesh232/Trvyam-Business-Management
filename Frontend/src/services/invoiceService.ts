import { apiEndpoints } from '../constants/apiEndpoints';
import type { CancelInvoiceRequest, Invoice, InvoiceListItem, InvoiceStatus, PagedResult } from '../types/api';
import { apiClient } from '../utils/apiClient';
import { compactParams } from '../utils/helpers';

export interface InvoiceListParams {
  q?: string;
  status?: InvoiceStatus;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
  sort?: string;
}

export const invoiceService = {
  async list(businessId: number, params: InvoiceListParams = {}): Promise<PagedResult<InvoiceListItem>> {
    return (await apiClient.get<PagedResult<InvoiceListItem>>(apiEndpoints.invoices(businessId), { params: compactParams({ ...params }) })).data;
  },
  async get(businessId: number, id: number): Promise<Invoice> {
    return (await apiClient.get<Invoice>(apiEndpoints.invoice(businessId, id))).data;
  },
  /** Issues the tax invoice for a sale. The server numbers it and freezes the snapshot. */
  async issue(businessId: number, saleId: number): Promise<Invoice> {
    return (await apiClient.post<Invoice>(apiEndpoints.saleInvoice(businessId, saleId))).data;
  },
  async cancel(businessId: number, id: number, body: CancelInvoiceRequest): Promise<Invoice> {
    return (await apiClient.post<Invoice>(apiEndpoints.invoiceCancel(businessId, id), body)).data;
  },
};
