import React from 'react';
import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { SaleFormScreen } from '../../src/screens/Sales/SaleFormScreen';
import { businessService } from '../../src/services/businessService';
import { customerService } from '../../src/services/customerService';
import { productService } from '../../src/services/productService';
import { salesService } from '../../src/services/salesService';
import { initialBusinessState } from '../../src/store/reducers/businessReducer';
import { initialSaleState } from '../../src/store/reducers/saleReducer';
import type { CatalogProduct, Customer, MyPermissions, PermissionKey, SalesOrder } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/salesService');
jest.mock('../../src/services/customerService');
jest.mock('../../src/services/productService');
jest.mock('../../src/services/businessService');
const sales = salesService as jest.Mocked<typeof salesService>;
const customers = customerService as jest.Mocked<typeof customerService>;
const products = productService as jest.Mocked<typeof productService>;
const businesses = businessService as jest.Mocked<typeof businessService>;

const ravi: Customer = { id: 5, mobile: '9876543210', name: 'Ravi Kumar', createdAt: '2026-11-01T00:00:00Z', businessIds: [7] };
const rod: CatalogProduct = { id: 3, name: 'Steel Rod', sku: 'SR-1', sellingPrice: 440, gstRate: 18, unit: 'kg', hsnCode: '7214' };
const wire: CatalogProduct = { id: 4, name: 'Copper Wire', sku: 'CW-1', sellingPrice: 50, gstRate: 12, unit: 'm', hsnCode: null };
const saved = { id: 21, businessId: 7 } as SalesOrder;
const existing: SalesOrder = {
  id: 11, businessId: 7, orderDate: '2026-11-20', customer: { id: 5, name: 'Ravi Kumar', mobile: '9876543210' }, subtotal: 1100, discountAmount: 100, taxableAmount: 1000, gstAmount: 180, finalAmount: 1180,
  placeOfSupplyState: '27', totalReceived: 0, outstanding: 1180, paymentStatus: 'Unpaid', invoiceId: null, createdBy: 2, createdByName: 'Asha', createdAt: '2026-11-20T10:00:00Z',
  items: [{ id: 1, productId: 3, productName: 'Steel Rod', hsnCode: '7214', quantity: 2.5, unit: 'kg', unitPrice: 440, discountAmount: 100, gstRate: 18, taxableAmount: 1000, gstAmount: 180, totalAmount: 1180 }],
  canEdit: true, canDelete: true, returnedAmount: 0, netAmount: 1180, refundDue: 0,
};

const perms = (...granted: PermissionKey[]): MyPermissions => ({ businessId: 7, role: 'Member', permissions: Object.fromEntries(granted.map(p => [p, true])) as never });
const ALL: PermissionKey[] = ['ViewSales', 'AddSales', 'ViewCustomers', 'ViewProducts'];
const memberState = (granted: PermissionKey[], extra: object = {}) => ({ ...stateFor(memberUser), business: { ...initialBusinessState, permissionsByBusiness: { 7: perms(...granted) } }, ...extra });
const withExisting = { sale: { ...initialSaleState, details: { '7:11': { order: existing, status: 'succeeded' as const, error: null } } } };
const props = (params: object = {}, nav: object = {}) => ({ route: { key: 'f', name: 'SaleForm', params: { businessId: 7, ...params } } as never, navigation: nav as never });
const settle = () => act(async () => {});
const type = (utils: ReturnType<typeof renderWithStore>, id: string, text: string) => fireEvent.changeText(utils.getByTestId(id), text);

beforeEach(() => {
  resetMocks(sales, customers, products, businesses);
  businesses.myPermissions.mockResolvedValue(perms(...ALL));
  customers.list.mockResolvedValue({ items: [ravi], total: 1, page: 1, pageSize: 5 });
  products.catalog.mockResolvedValue({ items: [rod, wire], total: 2, page: 1, pageSize: 8 });
  products.saleLookup.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 8 });
  customers.saleLookup.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 5 });
});

describe('SaleFormScreen (create)', () => {
  it('picks a customer, adds products, and sends exactly what was typed (member: no price override)', async () => {
    sales.create.mockResolvedValue(saved);
    const replace = jest.fn();
    const utils = renderWithStore(<SaleFormScreen {...props({}, { replace })} />, memberState(ALL));
    fireEvent.press(await utils.findByTestId('sale-customer-5'));
    expect(utils.getByTestId('sale-customer-selected')).toBeTruthy();
    fireEvent.press(await utils.findByTestId('sale-product-3'));
    fireEvent.press(await utils.findByTestId('sale-product-4'));
    expect(utils.queryByTestId('sale-line-price-3')).toBeNull();
    type(utils, 'sale-line-quantity-3', '2.5');
    type(utils, 'sale-line-discount-3', '10');
    type(utils, 'sale-order-discount', '5');
    type(utils, 'sale-date', '2026-11-21');
    fireEvent.press(utils.getByTestId('sale-save'));
    await waitFor(() => expect(sales.create).toHaveBeenCalled());
    expect(sales.create).toHaveBeenCalledWith(7, {
      customerId: 5, orderDate: '2026-11-21', orderDiscount: 5,
      items: [{ productId: 3, quantity: 2.5, unitPrice: null, itemDiscount: 10 }, { productId: 4, quantity: 1, unitPrice: null, itemDiscount: 0 }],
    });
    await waitFor(() => expect(replace).toHaveBeenCalledWith('SaleDetail', { businessId: 7, saleId: 21 }));
  });

  it('lets an Admin override the price, and sends it', async () => {
    businesses.myPermissions.mockResolvedValue(perms());
    sales.create.mockResolvedValue(saved);
    const utils = renderWithStore(<SaleFormScreen {...props({}, { replace: jest.fn() })} />, stateFor(adminUser));
    fireEvent.press(await utils.findByTestId('sale-customer-5'));
    fireEvent.press(await utils.findByTestId('sale-product-3'));
    type(utils, 'sale-line-price-3', '400');
    fireEvent.press(utils.getByTestId('sale-save'));
    await waitFor(() => expect(sales.create).toHaveBeenCalled());
    expect(sales.create.mock.calls[0][1].items[0].unitPrice).toBe(400);
  });

  it('does not add the same product twice, and removes a line', async () => {
    const utils = renderWithStore(<SaleFormScreen {...props()} />, memberState(ALL));
    fireEvent.press(await utils.findByTestId('sale-product-3'));
    expect(await utils.findByText('Added')).toBeTruthy();
    fireEvent.press(utils.getByTestId('sale-product-3'));
    expect(utils.getAllByTestId('sale-line-3')).toHaveLength(1);
    fireEvent.press(utils.getByTestId('sale-line-remove-3'));
    expect(utils.queryByTestId('sale-line-3')).toBeNull();
  });

  it('shows what is missing and sends nothing', async () => {
    const utils = renderWithStore(<SaleFormScreen {...props()} />, memberState(ALL));
    await utils.findByTestId('sale-product-3');
    fireEvent.press(utils.getByTestId('sale-save'));
    expect(await utils.findByTestId('sale-customer-error')).toBeTruthy();
    expect(utils.getByTestId('sale-lines-error')).toBeTruthy();
    fireEvent.press(utils.getByTestId('sale-product-3'));
    type(utils, 'sale-line-quantity-3', '0');
    fireEvent.press(utils.getByTestId('sale-save'));
    expect(await utils.findByTestId('sale-line-quantity-3-error')).toBeTruthy();
    expect(sales.create).not.toHaveBeenCalled();
  });

  it('shows the server message when the save is refused, and stays on the form', async () => {
    sales.create.mockRejectedValue(new ApiError({ message: 'Validation failed', status: 422, fieldErrors: { items: ['One or more products are not available for this business.'] } }));
    const replace = jest.fn();
    const utils = renderWithStore(<SaleFormScreen {...props({}, { replace })} />, memberState(ALL));
    fireEvent.press(await utils.findByTestId('sale-customer-5'));
    fireEvent.press(await utils.findByTestId('sale-product-3'));
    fireEvent.press(utils.getByTestId('sale-save'));
    expect(await utils.findByText('One or more products are not available for this business.')).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it('finds or adds a customer by mobile (AddCustomers) and uses the result', async () => {
    businesses.myPermissions.mockResolvedValue(perms('AddSales', 'AddCustomers', 'ViewProducts'));
    customers.resolve.mockResolvedValue({ customer: ravi, created: false, newlyLinked: true });
    const utils = renderWithStore(<SaleFormScreen {...props()} />, memberState(['AddSales', 'AddCustomers', 'ViewProducts']));
    type(utils, 'sale-new-mobile', '98765 43210');
    fireEvent.press(utils.getByTestId('sale-new-customer-use'));
    expect(await utils.findByTestId('sale-customer-selected')).toBeTruthy();
    expect(customers.resolve).toHaveBeenCalledWith(7, { mobile: '98765 43210', name: null, address: null, stateCode: null, gstin: null });
    expect(customers.list).not.toHaveBeenCalled();
  });

  it('shows the server\'s name message for a new mobile, and a bad mobile is caught locally', async () => {
    businesses.myPermissions.mockResolvedValue(perms('AddSales', 'AddCustomers'));
    customers.resolve.mockRejectedValue(new ApiError({ message: 'Validation failed', status: 422, fieldErrors: { name: ['Customer name is required for a new customer.'] } }));
    const utils = renderWithStore(<SaleFormScreen {...props()} />, memberState(['AddSales', 'AddCustomers']));
    type(utils, 'sale-new-mobile', '123');
    fireEvent.press(utils.getByTestId('sale-new-customer-use'));
    expect(await utils.findByText('Enter a valid mobile number')).toBeTruthy();
    expect(customers.resolve).not.toHaveBeenCalled();
    type(utils, 'sale-new-mobile', '9123456789');
    fireEvent.press(utils.getByTestId('sale-new-customer-use'));
    expect(await utils.findByText('Customer name is required for a new customer.')).toBeTruthy();
  });

  it('lets an AddSales-only member search customers (2+ characters) and products through the sale lookups', async () => {
    businesses.myPermissions.mockResolvedValue(perms('AddSales'));
    customers.saleLookup.mockResolvedValue({ items: [ravi], total: 1, page: 1, pageSize: 5 });
    products.saleLookup.mockResolvedValue({ items: [rod], total: 1, page: 1, pageSize: 8 });
    const utils = renderWithStore(<SaleFormScreen {...props()} />, memberState(['AddSales']));
    expect(await utils.findByTestId('sale-customer-search-hint')).toBeTruthy();
    expect(await utils.findByTestId('sale-product-3')).toBeTruthy();
    expect(customers.saleLookup).not.toHaveBeenCalled();   // nothing typed yet: no request, no browsing
    type(utils, 'sale-customer-search', 'r');
    await settle();
    expect(customers.saleLookup).not.toHaveBeenCalled();   // one character is not enough
    type(utils, 'sale-customer-search', 'Ravi');
    fireEvent.press(await utils.findByTestId('sale-customer-5'));
    expect(utils.getByTestId('sale-customer-selected')).toBeTruthy();
    expect(customers.saleLookup).toHaveBeenCalledWith(7, { q: 'Ravi', page: 1, pageSize: 5 });
    expect(customers.list).not.toHaveBeenCalled();
    expect(products.catalog).not.toHaveBeenCalled();
    expect(products.saleLookup).toHaveBeenCalled();
  });

  it('lets the customer be changed before saving', async () => {
    const utils = renderWithStore(<SaleFormScreen {...props()} />, memberState(ALL));
    fireEvent.press(await utils.findByTestId('sale-customer-5'));
    fireEvent.press(utils.getByTestId('sale-customer-change'));
    expect(await utils.findByTestId('sale-customer-picker')).toBeTruthy();
  });
});

describe('SaleFormScreen (edit)', () => {
  it('opens with the saved lines, hides the customer, and saves an update with the same totals basis', async () => {
    sales.update.mockResolvedValue({ ...existing });
    const goBack = jest.fn();
    const utils = renderWithStore(<SaleFormScreen {...props({ saleId: 11 }, { goBack })} />, memberState(['ViewSales', 'ViewProducts'], withExisting));
    expect(utils.getByText('Steel Rod')).toBeTruthy();
    expect(utils.queryByTestId('sale-customer-picker')).toBeNull();
    expect((utils.getByTestId('sale-line-quantity-3').props as { value: string }).value).toBe('2.5');
    expect((utils.getByTestId('sale-line-discount-3').props as { value: string }).value).toBe('100');
    expect(utils.getByTestId('sale-edit-note')).toBeTruthy();
    fireEvent.press(utils.getByTestId('sale-save'));
    await waitFor(() => expect(sales.update).toHaveBeenCalledWith(7, 11, { orderDate: '2026-11-20', orderDiscount: 0, items: [{ productId: 3, quantity: 2.5, unitPrice: null, itemDiscount: 100 }] }));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('keeps the sold price for an Admin so an old price is not silently changed', async () => {
    businesses.myPermissions.mockResolvedValue(perms());
    sales.update.mockResolvedValue({ ...existing });
    const utils = renderWithStore(<SaleFormScreen {...props({ saleId: 11 }, { goBack: jest.fn() })} />, stateFor(adminUser, withExisting));
    expect((utils.getByTestId('sale-line-price-3').props as { value: string }).value).toBe('440');
    fireEvent.press(utils.getByTestId('sale-save'));
    await waitFor(() => expect(sales.update).toHaveBeenCalled());
    expect(sales.update.mock.calls[0][2].items[0].unitPrice).toBe(440);
  });

  it('refuses to open a sale the server says cannot be changed', async () => {
    const locked = { sale: { ...initialSaleState, details: { '7:11': { order: { ...existing, canEdit: false }, status: 'succeeded' as const, error: null } } } };
    const utils = renderWithStore(<SaleFormScreen {...props({ saleId: 11 })} />, memberState(['ViewSales'], locked));
    expect(await utils.findByTestId('sale-cannot-change')).toBeTruthy();
    expect(utils.queryByTestId('sale-save')).toBeNull();
  });

  it('says so when the sale is not loaded', async () => {
    const utils = renderWithStore(<SaleFormScreen {...props({ saleId: 99 })} />, memberState(['ViewSales']));
    expect(await utils.findByText('This sale could not be found.')).toBeTruthy();
  });

  it('shows the server message when an edit is refused (e.g. payments exceed the new total)', async () => {
    sales.update.mockRejectedValue(new ApiError({ message: 'The new total (500.00) is lower than the amount already received (800.00). Reverse a payment first.', status: 409 }));
    const goBack = jest.fn();
    const utils = renderWithStore(<SaleFormScreen {...props({ saleId: 11 }, { goBack })} />, memberState(['ViewSales', 'ViewProducts'], withExisting));
    fireEvent.press(utils.getByTestId('sale-save'));
    expect(await utils.findByText(/lower than the amount already received/)).toBeTruthy();
    expect(goBack).not.toHaveBeenCalled();
  });
});
