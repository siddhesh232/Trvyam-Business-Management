import { apiEndpoints } from '../constants/apiEndpoints';
import type { CatalogProduct, PagedResult, Product, SaveProductRequest } from '../types/api';
import { apiClient } from '../utils/apiClient';
import { compactParams } from '../utils/helpers';

export interface ProductListParams {
  q?: string;
  category?: string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
  sort?: string;
}

export const productService = {
  /** Admin catalogue (includes cost price and business mapping). */
  async list(params: ProductListParams = {}): Promise<PagedResult<Product>> {
    return (await apiClient.get<PagedResult<Product>>(apiEndpoints.products, { params: compactParams({ ...params }) })).data;
  },
  async create(body: SaveProductRequest): Promise<Product> {
    return (await apiClient.post<Product>(apiEndpoints.products, body)).data;
  },
  async update(id: number, body: SaveProductRequest): Promise<Product> {
    return (await apiClient.put<Product>(apiEndpoints.product(id), body)).data;
  },
  async remove(id: number): Promise<void> {
    await apiClient.delete(apiEndpoints.product(id));
  },
  /** Active products mapped to one business, without cost price (needs ViewProducts there). */
  async catalog(businessId: number, params: ProductListParams = {}): Promise<PagedResult<CatalogProduct>> {
    return (await apiClient.get<PagedResult<CatalogProduct>>(apiEndpoints.businessProducts(businessId), { params: compactParams({ ...params }) })).data;
  },
  /** Same products for the sale form's picker, but needs only AddSales / EditOwnSales (not ViewProducts). */
  async saleLookup(businessId: number, params: ProductListParams = {}): Promise<PagedResult<CatalogProduct>> {
    return (await apiClient.get<PagedResult<CatalogProduct>>(apiEndpoints.saleProductLookup(businessId), { params: compactParams({ ...params }) })).data;
  },
};
