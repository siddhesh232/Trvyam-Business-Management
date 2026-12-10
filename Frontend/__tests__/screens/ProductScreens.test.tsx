import React from 'react';
import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { BusinessCatalogScreen } from '../../src/screens/Products/BusinessCatalogScreen';
import { BusinessProductFormScreen } from '../../src/screens/Products/BusinessProductFormScreen';
import { ProductFormScreen } from '../../src/screens/Products/ProductFormScreen';
import { ProductListScreen } from '../../src/screens/Products/ProductListScreen';
import { businessService } from '../../src/services/businessService';
import { categoryService, productService } from '../../src/services/productService';
import { initialBusinessState } from '../../src/store/reducers/businessReducer';
import { initialProductState } from '../../src/store/reducers/productReducer';
import type { CatalogProduct, MyPermissions, Product } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const { useEffect } = jest.requireActual('react');
  return { ...actual, useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('../../src/services/productService');
jest.mock('../../src/services/businessService');
const products = productService as jest.Mocked<typeof productService>;
const categories = categoryService as jest.Mocked<typeof categoryService>;
const businesses = businessService as jest.Mocked<typeof businessService>;

const bottle: Product = { id: 4, name: 'Steel Bottle', description: 'Insulated', sku: 'SB-1', category: 'Kitchen', sellingPrice: 499.5, purchasePrice: 300, gstRate: 18, hsnCode: '7323', unit: 'pcs', isActive: true, businessIds: [7] };
const shopBusinesses = [{ id: 7, name: 'Shree Traders', isActive: true, memberCount: 1 }, { id: 8, name: 'Corner Shop', isActive: true, memberCount: 0 }];
const stateWith = (items: Product[]) => ({
  ...stateFor(adminUser),
  product: { ...initialProductState, items, total: items.length, page: 1, status: 'succeeded' as const },
  business: { ...initialBusinessState, items: shopBusinesses, total: 2 },
});
const settle = () => act(async () => {});
const fill = (utils: ReturnType<typeof renderWithStore>, values: Record<string, string>) => Object.entries(values).forEach(([n, t]) => fireEvent.changeText(utils.getByTestId(`input-${n}`), t));
const listProps = (navigate = jest.fn()) => ({ route: { key: 'l', name: 'ProductList' } as never, navigation: { navigate } as never });

describe('ProductListScreen', () => {
  beforeEach(() => resetMocks(products, businesses));

  it('lists products with prices (cost visible to the Admin) and opens the editor', async () => {
    products.list.mockResolvedValue({ items: [bottle, { ...bottle, id: 5, name: 'Old Mug', sku: 'OM-1', isActive: false }], total: 2, page: 1, pageSize: 20 });
    const navigate = jest.fn();
    const utils = renderWithStore(<ProductListScreen {...listProps(navigate)} />, stateFor(adminUser));
    expect(await utils.findByTestId('product-4')).toBeTruthy();
    expect(utils.getByText('Inactive')).toBeTruthy();
    expect(utils.getAllByText('Cost', { exact: false }).length).toBe(2);
    fireEvent.press(utils.getByTestId('product-4'));
    expect(navigate).toHaveBeenCalledWith('ProductForm', { productId: 4 });
    fireEvent.press(utils.getByTestId('add-product'));
    expect(navigate).toHaveBeenCalledWith('ProductForm', {});
  });

  it('shows an empty state and a friendly error', async () => {
    products.list.mockResolvedValueOnce({ items: [], total: 0, page: 1, pageSize: 20 });
    const a = renderWithStore(<ProductListScreen {...listProps()} />, stateFor(adminUser));
    expect(await a.findByText('No products yet')).toBeTruthy();
    a.unmount();
    products.list.mockRejectedValueOnce(new ApiError({ message: 'Server is down', status: 500 }));
    const b = renderWithStore(<ProductListScreen {...listProps()} />, stateFor(adminUser));
    expect(await b.findByText('Server is down')).toBeTruthy();
  });

  it('never calls the API for a non-Admin', async () => {
    const utils = renderWithStore(<ProductListScreen {...listProps()} />, stateFor(memberUser));
    expect(await utils.findByText('Only the Admin can manage the product catalogue.')).toBeTruthy();
    expect(utils.queryByTestId('add-product')).toBeNull();
    expect(products.list).not.toHaveBeenCalled();
  });
});

describe('ProductFormScreen', () => {
  beforeEach(() => {
    resetMocks(products, businesses);
    businesses.list.mockResolvedValue({ items: shopBusinesses, total: 2, page: 1, pageSize: 100 });
  });
  const formProps = (params: object, goBack = jest.fn()) => ({ route: { key: 'f', name: 'ProductForm', params } as never, navigation: { goBack } as never });

  it('creates a product from typed values and the chosen businesses', async () => {
    products.create.mockResolvedValue(bottle);
    const goBack = jest.fn();
    const utils = renderWithStore(<ProductFormScreen {...formProps({}, goBack)} />, stateWith([]));
    await settle();
    fill(utils, { name: 'Steel Bottle', sku: 'SB-1', sellingPrice: '499.50', purchasePrice: '300', hsnCode: '7323' });
    fireEvent.press(utils.getByTestId('business-7'));
    fireEvent.press(utils.getByTestId('product-save'));
    await waitFor(() =>
      expect(products.create).toHaveBeenCalledWith({ name: 'Steel Bottle', description: null, sku: 'SB-1', category: null, sellingPrice: 499.5, purchasePrice: 300, gstRate: 18, hsnCode: '7323', unit: 'pcs', isActive: true, businessIds: [7], stockQuantity: null }),
    );
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('blocks invalid input without calling the API', async () => {
    const utils = renderWithStore(<ProductFormScreen {...formProps({})} />, stateWith([]));
    await settle();
    fill(utils, { name: '', sku: '', sellingPrice: '12.345', gstRate: '150', hsnCode: '12' });
    fireEvent.press(utils.getByTestId('product-save'));
    expect(await utils.findByTestId('error-name')).toBeTruthy();
    expect(utils.getByTestId('error-sku')).toBeTruthy();
    expect(utils.getByTestId('error-sellingPrice')).toBeTruthy();
    expect(utils.getByTestId('error-gstRate')).toBeTruthy();
    expect(utils.getByTestId('error-hsnCode')).toBeTruthy();
    expect(products.create).not.toHaveBeenCalled();
  });

  it('shows the server error for a duplicate SKU and stays on the form', async () => {
    products.create.mockRejectedValue(new ApiError({ message: 'Conflict', status: 409, fieldErrors: { Sku: ['A product with this SKU already exists.'] } }));
    const goBack = jest.fn();
    const utils = renderWithStore(<ProductFormScreen {...formProps({}, goBack)} />, stateWith([]));
    await settle();
    fill(utils, { name: 'Steel Bottle', sku: 'SB-1', sellingPrice: '499.50' });
    fireEvent.press(utils.getByTestId('product-save'));
    expect(await utils.findByText('A product with this SKU already exists.')).toBeTruthy();
    expect(goBack).not.toHaveBeenCalled();
  });

  it('edits an existing product: prefilled, can deactivate and re-map businesses', async () => {
    products.update.mockResolvedValue({ ...bottle, isActive: false, businessIds: [8] });
    const utils = renderWithStore(<ProductFormScreen {...formProps({ productId: 4 })} />, stateWith([bottle]));
    await settle();
    expect(utils.getByTestId('input-name').props.value).toBe('Steel Bottle');
    expect(utils.getByTestId('input-purchasePrice').props.value).toBe('300');
    fireEvent(utils.getByTestId('product-active'), 'valueChange', false);
    fireEvent.press(utils.getByTestId('business-7'));
    fireEvent.press(utils.getByTestId('business-8'));
    fireEvent.press(utils.getByTestId('product-save'));
    await waitFor(() =>
      expect(products.update).toHaveBeenCalledWith(4, { name: 'Steel Bottle', description: 'Insulated', sku: 'SB-1', category: 'Kitchen', sellingPrice: 499.5, purchasePrice: 300, gstRate: 18, hsnCode: '7323', unit: 'pcs', isActive: false, businessIds: [8], stockQuantity: null }),
    );
  });

  it('confirms before deleting', async () => {
    products.remove.mockResolvedValue();
    const goBack = jest.fn();
    const utils = renderWithStore(<ProductFormScreen {...formProps({ productId: 4 }, goBack)} />, stateWith([bottle]));
    await settle();
    fireEvent.press(utils.getByTestId('product-delete'));
    expect(products.remove).not.toHaveBeenCalled();
    fireEvent.press(utils.getByTestId('confirm-dialog-confirm'));
    await waitFor(() => expect(products.remove).toHaveBeenCalledWith(4));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('is unavailable to a non-Admin and loads nothing', () => {
    const utils = renderWithStore(<ProductFormScreen {...formProps({})} />, stateFor(memberUser));
    expect(utils.getByText('Only the Admin can manage the product catalogue.')).toBeTruthy();
    expect(utils.queryByTestId('product-save')).toBeNull();
    expect(businesses.list).not.toHaveBeenCalled();
  });
});

describe('BusinessCatalogScreen', () => {
  beforeEach(() => resetMocks(products, businesses));
  const route = { key: 'c', name: 'BusinessCatalog', params: { businessId: 7 } } as never;
  const item: CatalogProduct = { id: 4, name: 'Steel Bottle', sku: 'SB-1', category: 'Kitchen', sellingPrice: 499.5, gstRate: 18, hsnCode: '7323', unit: 'pcs' };
  const permissions = (viewProducts: boolean): MyPermissions => ({ businessId: 7, role: 'Member', permissions: { ViewBusiness: true, ViewProducts: viewProducts } as never });
  const memberWith = (viewProducts: boolean) => ({ ...stateFor(memberUser), business: { ...initialBusinessState, permissionsByBusiness: { 7: permissions(viewProducts) } } });

  it('shows a member the sellable products with selling price only', async () => {
    businesses.myPermissions.mockResolvedValue(permissions(true));
    products.catalog.mockResolvedValue({ items: [item], total: 1, page: 1, pageSize: 20 });
    const utils = renderWithStore(<BusinessCatalogScreen route={route} navigation={{} as never} />, memberWith(true));
    expect(await utils.findByTestId('catalog-4')).toBeTruthy();
    expect(utils.getByText('Steel Bottle')).toBeTruthy();
    expect(utils.queryByText('Cost', { exact: false })).toBeNull();
    expect(products.catalog).toHaveBeenCalledWith(7, { page: 1, pageSize: 20 });
  });

  it('does not request the catalogue when the member lacks ViewProducts', async () => {
    businesses.myPermissions.mockResolvedValue(permissions(false));
    const utils = renderWithStore(<BusinessCatalogScreen route={route} navigation={{} as never} />, memberWith(false));
    expect(await utils.findByText('You do not have access to products in this business.')).toBeTruthy();
    await settle();
    expect(products.catalog).not.toHaveBeenCalled();
  });

  it('shows the empty state and a retryable error', async () => {
    businesses.myPermissions.mockResolvedValue(permissions(true));
    products.catalog.mockResolvedValueOnce({ items: [], total: 0, page: 1, pageSize: 20 });
    const a = renderWithStore(<BusinessCatalogScreen route={route} navigation={{} as never} />, memberWith(true));
    expect(await a.findByText('No products available')).toBeTruthy();
    a.unmount();
    products.catalog.mockRejectedValueOnce(new ApiError({ message: 'Server is down', status: 500 }));
    const b = renderWithStore(<BusinessCatalogScreen route={route} navigation={{} as never} />, memberWith(true));
    expect(await b.findByText('Server is down')).toBeTruthy();
  });
});

describe('Member product management (AddProducts / EditProducts)', () => {
  beforeEach(() => {
    resetMocks(products, businesses, categories);
    categories.list.mockResolvedValue([{ id: 1, name: 'Vegetables' }]);
  });
  const mushroom: CatalogProduct = { id: 9, name: 'Mushroom', sku: 'M-1', category: 'Vegetables', sellingPrice: 40, gstRate: 5, hsnCode: null, unit: 'kg', stockQuantity: 90 };
  const perms = (p: Record<string, boolean>): MyPermissions => ({ businessId: 7, role: 'Member', permissions: { ViewBusiness: true, ...p } as never });
  const stateWithPerms = (p: Record<string, boolean>, items: CatalogProduct[] = []) => ({
    ...stateFor(memberUser),
    business: { ...initialBusinessState, permissionsByBusiness: { 7: perms(p) } },
    product: { ...initialProductState, catalogByBusiness: { 7: { items, total: items.length, page: 1, status: 'succeeded' as const, error: null } } },
  });

  it('opens the catalogue with only AddProducts, shows stock and offers "Add product"', async () => {
    businesses.myPermissions.mockResolvedValue(perms({ AddProducts: true }));
    products.catalog.mockResolvedValue({ items: [mushroom], total: 1, page: 1, pageSize: 20 });
    const navigate = jest.fn();
    const utils = renderWithStore(<BusinessCatalogScreen route={{ key: 'c', name: 'BusinessCatalog', params: { businessId: 7 } } as never} navigation={{ navigate } as never} />, stateWithPerms({ AddProducts: true }));
    expect(await utils.findByTestId('catalog-stock-9')).toHaveTextContent('In stock: 90 kg');
    fireEvent.press(utils.getByTestId('catalog-add-product'));
    expect(navigate).toHaveBeenCalledWith('BusinessProductForm', { businessId: 7 });
    fireEvent.press(utils.getByTestId('catalog-9'));
    expect(navigate).toHaveBeenCalledTimes(1);   // no EditProducts: tapping a product does nothing
  });

  it('adds a product with a category chosen from the dropdown, cost price and stock', async () => {
    businesses.myPermissions.mockResolvedValue(perms({ AddProducts: true }));
    products.createForBusiness.mockResolvedValue({ ...mushroom, id: 10 });
    const goBack = jest.fn();
    const utils = renderWithStore(<BusinessProductFormScreen route={{ key: 'f', name: 'BusinessProductForm', params: { businessId: 7 } } as never} navigation={{ goBack } as never} />, stateWithPerms({ AddProducts: true }));
    fill(utils, { name: 'Mushroom', sku: 'M-1', sellingPrice: '40', purchasePrice: '25', gstRate: '5', unit: 'kg', stockQuantity: '100' });
    fireEvent.press(utils.getByTestId('member-product-category'));
    fireEvent.press(await utils.findByTestId('member-product-category-option-1'));
    fireEvent.press(utils.getByTestId('member-product-save'));
    await waitFor(() =>
      expect(products.createForBusiness).toHaveBeenCalledWith(7, { name: 'Mushroom', description: null, sku: 'M-1', category: 'Vegetables', sellingPrice: 40, gstRate: 5, hsnCode: null, unit: 'kg', stockQuantity: 100, purchasePrice: 25 }),
    );
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('adds a new category from the dropdown on behalf of the business', async () => {
    businesses.myPermissions.mockResolvedValue(perms({ AddProducts: true }));
    categories.create.mockResolvedValue({ id: 2, name: 'Fungi' });
    const utils = renderWithStore(<BusinessProductFormScreen route={{ key: 'f', name: 'BusinessProductForm', params: { businessId: 7 } } as never} navigation={{ goBack: jest.fn() } as never} />, stateWithPerms({ AddProducts: true }));
    fireEvent.press(utils.getByTestId('member-product-category'));
    fireEvent.changeText(await utils.findByTestId('member-product-category-new'), 'Fungi');
    fireEvent.press(utils.getByTestId('member-product-category-add'));
    await waitFor(() => expect(categories.create).toHaveBeenCalledWith('Fungi', 7));
    await waitFor(() => expect(utils.getByTestId('member-product-category')).toHaveTextContent('Fungi', { exact: false }));
  });

  it('edits a product without sending the cost price', async () => {
    businesses.myPermissions.mockResolvedValue(perms({ EditProducts: true }));
    products.updateForBusiness.mockResolvedValue(mushroom);
    const utils = renderWithStore(<BusinessProductFormScreen route={{ key: 'f', name: 'BusinessProductForm', params: { businessId: 7, productId: 9 } } as never} navigation={{ goBack: jest.fn() } as never} />, stateWithPerms({ EditProducts: true }, [mushroom]));
    expect(utils.queryByTestId('input-purchasePrice')).toBeNull();
    fill(utils, { stockQuantity: '80' });
    fireEvent.press(utils.getByTestId('member-product-save'));
    await waitFor(() =>
      expect(products.updateForBusiness).toHaveBeenCalledWith(7, 9, { name: 'Mushroom', description: null, sku: 'M-1', category: 'Vegetables', sellingPrice: 40, gstRate: 5, hsnCode: null, unit: 'kg', stockQuantity: 80 }),
    );
  });

  it('refuses the form without the matching permission', () => {
    businesses.myPermissions.mockResolvedValue(perms({ AddProducts: true }));
    const utils = renderWithStore(<BusinessProductFormScreen route={{ key: 'f', name: 'BusinessProductForm', params: { businessId: 7, productId: 9 } } as never} navigation={{ goBack: jest.fn() } as never} />, stateWithPerms({ AddProducts: true }, [mushroom]));
    expect(utils.getByText('You do not have access to products in this business.')).toBeTruthy();
    expect(utils.queryByTestId('member-product-save')).toBeNull();
  });
});
