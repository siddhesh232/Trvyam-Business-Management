import { apiEndpoints } from '../constants/apiEndpoints';
import type { Customer, PagedResult, ResolveCustomerRequest, ResolveCustomerResponse, UpdateCustomerRequest } from '../types/api';
import { apiClient } from '../utils/apiClient';
import { compactParams } from '../utils/helpers';

export interface CustomerListParams {
  q?: string;
  page?: number;
  pageSize?: number;
  sort?: string;
}

export const customerService = {
  async list(businessId: number, params: CustomerListParams = {}): Promise<PagedResult<Customer>> {
    return (await apiClient.get<PagedResult<Customer>>(apiEndpoints.customers(businessId), { params: compactParams({ ...params }) })).data;
  },
  /** Sale-form customer search for a member with AddSales but not ViewCustomers. The server needs 2+ characters in q. */
  async saleLookup(businessId: number, params: CustomerListParams = {}): Promise<PagedResult<Customer>> {
    return (await apiClient.get<PagedResult<Customer>>(apiEndpoints.saleCustomerLookup(businessId), { params: compactParams({ ...params }) })).data;
  },
  /** Admin only: the whole shared customer database, with every business tag. */
  async listAll(params: CustomerListParams = {}): Promise<PagedResult<Customer>> {
    return (await apiClient.get<PagedResult<Customer>>(apiEndpoints.allCustomers, { params: compactParams({ ...params }) })).data;
  },
  /** Admin only: edit any customer's details. */
  async updateAny(id: number, body: UpdateCustomerRequest): Promise<Customer> {
    return (await apiClient.put<Customer>(apiEndpoints.anyCustomer(id), body)).data;
  },
  /** Finds the customer by mobile or creates them, and tags this business. Never duplicates a customer. */
  async resolve(businessId: number, body: ResolveCustomerRequest): Promise<ResolveCustomerResponse> {
    return (await apiClient.post<ResolveCustomerResponse>(apiEndpoints.customerResolve(businessId), body)).data;
  },
  async update(businessId: number, id: number, body: UpdateCustomerRequest): Promise<Customer> {
    return (await apiClient.put<Customer>(apiEndpoints.customer(businessId, id), body)).data;
  },
};
