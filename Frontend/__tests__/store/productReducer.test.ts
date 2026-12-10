import { logout } from '../../src/store/actions/authActions';
import { deleteProduct, fetchCatalog, fetchProducts, saveProduct } from '../../src/store/actions/productActions';
import { createAppStore } from '../../src/store/store';
import { productService } from '../../src/services/productService';
import type { CatalogProduct, Product, SaveProductRequest } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { resetMocks } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/productService');
const service = productService as jest.Mocked<typeof productService>;
const make = (id: number, over: Partial<Product> = {}): Product => ({ id, name: `P${id}`, sku: `S${id}`, sellingPrice: 100, purchasePrice: 60, gstRate: 18, unit: 'pcs', isActive: true, businessIds: [], ...over });
const catalogItem = (id: number): CatalogProduct => ({ id, name: `P${id}`, sku: `S${id}`, sellingPrice: 100, gstRate: 18, unit: 'pcs' });
const body: SaveProductRequest = { name: 'x', description: null, sku: 'X', category: null, sellingPrice: 1, purchasePrice: 1, gstRate: 5, hsnCode: null, unit: 'pcs', isActive: true, businessIds: [], stockQuantity: null };

describe('product slice', () => {
  beforeEach(() => resetMocks(service));

  it('pages and de-duplicates the admin list', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [make(1), make(2)], total: 3, page: 1, pageSize: 2 });
    await store.dispatch(fetchProducts({ page: 1 }));
    service.list.mockResolvedValueOnce({ items: [make(2), make(3)], total: 3, page: 2, pageSize: 2 });
    await store.dispatch(fetchProducts({ page: 2 }));
    expect(store.getState().product.items.map(p => p.id)).toEqual([1, 2, 3]);
  });

  it('creates, updates and deletes products in the list', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [make(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchProducts());
    service.create.mockResolvedValueOnce(make(2));
    await store.dispatch(saveProduct({ body }));
    expect(store.getState().product.items.map(p => p.id)).toEqual([2, 1]);
    expect(store.getState().product.total).toBe(2);

    service.update.mockResolvedValueOnce(make(1, { sellingPrice: 250 }));
    await store.dispatch(saveProduct({ id: 1, body }));
    expect(service.update).toHaveBeenCalledWith(1, body);
    expect(store.getState().product.items.find(p => p.id === 1)?.sellingPrice).toBe(250);

    service.remove.mockResolvedValueOnce();
    await store.dispatch(deleteProduct(2));
    expect(store.getState().product.items.map(p => p.id)).toEqual([1]);
    expect(store.getState().product.total).toBe(1);
  });

  it('keeps catalogue lists per business and drops them when a product changes', async () => {
    const store = createAppStore();
    service.catalog.mockResolvedValueOnce({ items: [catalogItem(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchCatalog({ businessId: 7 }));
    service.catalog.mockResolvedValueOnce({ items: [catalogItem(9)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchCatalog({ businessId: 8 }));
    expect(store.getState().product.catalogByBusiness[7].items.map(p => p.id)).toEqual([1]);
    expect(store.getState().product.catalogByBusiness[8].items.map(p => p.id)).toEqual([9]);

    service.create.mockResolvedValueOnce(make(3));
    await store.dispatch(saveProduct({ body }));
    expect(store.getState().product.catalogByBusiness).toEqual({});
  });

  it('records a failed catalogue load with its message and keeps field errors on failed saves', async () => {
    const store = createAppStore();
    service.catalog.mockRejectedValueOnce(new ApiError({ message: 'Server is down', status: 500 }));
    await store.dispatch(fetchCatalog({ businessId: 7 }));
    expect(store.getState().product.catalogByBusiness[7]).toMatchObject({ status: 'failed', error: { message: 'Server is down' } });

    service.create.mockRejectedValueOnce(new ApiError({ message: 'Conflict', status: 409, fieldErrors: { Sku: ['A product with this SKU already exists.'] } }));
    const result = await store.dispatch(saveProduct({ body }));
    expect(saveProduct.rejected.match(result) && result.payload?.fieldErrors).toEqual({ Sku: ['A product with this SKU already exists.'] });
  });

  it('forgets everything (cost prices included) on sign-out', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [make(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchProducts());
    await store.dispatch({ type: logout.fulfilled.type });
    expect(store.getState().product.items).toEqual([]);
    expect(store.getState().product.status).toBe('idle');
  });
});
