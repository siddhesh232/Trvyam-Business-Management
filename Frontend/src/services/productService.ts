import { apiEndpoints } from '../constants/apiEndpoints';
import type { CatalogProduct, MemberSaveProductRequest, PagedResult, Product, ProductCategory, SaveProductRequest } from '../types/api';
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
  /** Member adds a product to one business (AddProducts). */
  async createForBusiness(businessId: number, body: MemberSaveProductRequest): Promise<CatalogProduct> {
    return (await apiClient.post<CatalogProduct>(apiEndpoints.businessProducts(businessId), body)).data;
  },
  /** Member edits a product of one business (EditProducts). */
  async updateForBusiness(businessId: number, productId: number, body: MemberSaveProductRequest): Promise<CatalogProduct> {
    return (await apiClient.put<CatalogProduct>(apiEndpoints.businessProduct(businessId, productId), body)).data;
  },
  /** Same products for the sale form's picker, but needs only AddSales / EditOwnSales (not ViewProducts). */
  async saleLookup(businessId: number, params: ProductListParams = {}): Promise<PagedResult<CatalogProduct>> {
    return (await apiClient.get<PagedResult<CatalogProduct>>(apiEndpoints.saleProductLookup(businessId), { params: compactParams({ ...params }) })).data;
  },
};

export const categoryService = {
  /** The shared category list (any signed-in user). */
  async list(): Promise<ProductCategory[]> {
    return (await apiClient.get<ProductCategory[]>(apiEndpoints.categories)).data;
  },
  /** Adds a category (or returns the existing one with that name). Admin: no businessId; a member passes the business
   * where they hold AddProducts or EditProducts. */
  async create(name: string, businessId?: number): Promise<ProductCategory> {
    const url = businessId === undefined ? apiEndpoints.categories : apiEndpoints.businessCategories(businessId);
    return (await apiClient.post<ProductCategory>(url, { name })).data;
  },
  /** Admin only; refused while products use it. */
  async remove(id: number): Promise<void> {
    await apiClient.delete(apiEndpoints.category(id));
  },
};
