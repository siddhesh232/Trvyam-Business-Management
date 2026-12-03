import type { RootState } from '../reducers';

export const selectProductState = (s: RootState) => s.product;
export const selectProductById = (id: number) => (s: RootState) => s.product.items.find(p => p.id === id);
export const selectCatalogEntry = (businessId: number) => (s: RootState) => s.product.catalogByBusiness[businessId];
