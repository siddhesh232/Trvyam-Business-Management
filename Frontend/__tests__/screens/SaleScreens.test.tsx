import React from 'react';
import { act, fireEvent, waitFor, within } from '@testing-library/react-native';
import { SaleDetailScreen } from '../../src/screens/Sales/SaleDetailScreen';
import { SaleListScreen } from '../../src/screens/Sales/SaleListScreen';
import { businessService } from '../../src/services/businessService';
import { salesService } from '../../src/services/salesService';
import { initialBusinessState } from '../../src/store/reducers/businessReducer';
import type { MyPermissions, PermissionKey, SalesListItem, SalesOrder } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { rangeForPreset } from '../../src/utils/dateUtils';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const { useEffect } = jest.requireActual('react');
  return { ...actual, useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('../../src/services/salesService');
jest.mock('../../src/services/businessService');
const sales = salesService as jest.Mocked<typeof salesService>;
const businesses = businessService as jest.Mocked<typeof businessService>;

const row: SalesListItem = { id: 11, orderDate: '2026-11-20', customerId: 5, customerName: 'Ravi Kumar', customerMobile: '9876543210', finalAmount: 1180, totalReceived: 500, outstanding: 680, paymentStatus: 'PartiallyPaid', createdBy: 2, createdByName: 'Asha', itemCount: 2 };
const order: SalesOrder = {
  id: 11, businessId: 7, orderDate: '2026-11-20', customer: { id: 5, name: 'Ravi Kumar', mobile: '9876543210', gstin: '27ABCDE1234F1Z5' }, subtotal: 1100, discountAmount: 100, taxableAmount: 1000, gstAmount: 180, finalAmount: 1180,
  placeOfSupplyState: '27', totalReceived: 500, outstanding: 680, paymentStatus: 'PartiallyPaid', invoiceId: null, createdBy: 2, createdByName: 'Asha', createdAt: '2026-11-20T10:00:00Z',
  items: [{ id: 1, productId: 3, productName: 'Steel Rod', hsnCode: '7214', quantity: 2.5, unit: 'kg', unitPrice: 440, discountAmount: 100, gstRate: 18, taxableAmount: 1000, gstAmount: 180, totalAmount: 1180 }],
  canEdit: true, canDelete: true, returnedAmount: 0, netAmount: 1180, refundDue: 0,
};
const perms = (...granted: PermissionKey[]): MyPermissions => ({ businessId: 7, role: 'Member', permissions: Object.fromEntries(granted.map(p => [p, true])) as never });
const memberState = (...granted: PermissionKey[]) => ({ ...stateFor(memberUser), business: { ...initialBusinessState, permissionsByBusiness: { 7: perms(...granted) } } });
const listProps = (navigate = jest.fn()) => ({ route: { key: 'l', name: 'SaleList', params: { businessId: 7 } } as never, navigation: { navigate } as never });
const detailProps = (navigation: object = {}) => ({ route: { key: 'd', name: 'SaleDetail', params: { businessId: 7, saleId: 11 } } as never, navigation: navigation as never });
const settle = () => act(async () => {});

beforeEach(() => {
  resetMocks(sales, businesses);
  businesses.myPermissions.mockResolvedValue(perms('ViewSales'));
});

describe('SaleListScreen', () => {
  it('shows server amounts and status, and opens a sale', async () => {
    sales.list.mockResolvedValue({ items: [row], total: 1, page: 1, pageSize: 20 });
    const navigate = jest.fn();
    const utils = renderWithStore(<SaleListScreen {...listProps(navigate)} />, memberState('ViewSales'));
    expect(await utils.findByTestId('sale-11')).toBeTruthy();
    expect(utils.getByText('₹1,180.00')).toBeTruthy();
    expect(within(utils.getByTestId('sale-11')).getByText('Part paid')).toBeTruthy();
    expect(utils.getByText('Outstanding: ₹680.00')).toBeTruthy();
    fireEvent.press(utils.getByTestId('sale-11'));
    expect(navigate).toHaveBeenCalledWith('SaleDetail', { businessId: 7, saleId: 11 });
  });

  it('works for an Admin even when the server lists no permissions', async () => {
    businesses.myPermissions.mockResolvedValue(perms());
    sales.list.mockResolvedValue({ items: [row], total: 1, page: 1, pageSize: 20 });
    const utils = renderWithStore(<SaleListScreen {...listProps()} />, stateFor(adminUser));
    expect(await utils.findByTestId('sale-11')).toBeTruthy();
  });

  it('shows New sale only with AddSales, and opens the form', async () => {
    businesses.myPermissions.mockResolvedValue(perms('ViewSales', 'AddSales'));
    sales.list.mockResolvedValue({ items: [row], total: 1, page: 1, pageSize: 20 });
    const navigate = jest.fn();
    const utils = renderWithStore(<SaleListScreen {...listProps(navigate)} />, memberState('ViewSales', 'AddSales'));
    await utils.findByTestId('sale-11');
    fireEvent.press(utils.getByTestId('add-sale'));
    expect(navigate).toHaveBeenCalledWith('SaleForm', { businessId: 7 });
  });

  it('hides New sale from a view-only member', async () => {
    sales.list.mockResolvedValue({ items: [row], total: 1, page: 1, pageSize: 20 });
    const utils = renderWithStore(<SaleListScreen {...listProps()} />, memberState('ViewSales'));
    await utils.findByTestId('sale-11');
    expect(utils.queryByTestId('add-sale')).toBeNull();
  });

  it('gives an add-only member just the New sale button and never requests the list', async () => {
    businesses.myPermissions.mockResolvedValue(perms('AddSales'));
    const utils = renderWithStore(<SaleListScreen {...listProps()} />, memberState('AddSales'));
    expect(await utils.findByTestId('sales-add-only')).toBeTruthy();
    expect(utils.getByTestId('add-sale')).toBeTruthy();
    await settle();
    expect(sales.list).not.toHaveBeenCalled();
  });

  it('never requests the list without any sales permission and shows the no-access message', async () => {
    businesses.myPermissions.mockResolvedValue(perms());
    const utils = renderWithStore(<SaleListScreen {...listProps()} />, memberState());
    expect(await utils.findByText('You do not have access to sales in this business.')).toBeTruthy();
    await settle();
    expect(sales.list).not.toHaveBeenCalled();
  });

  it('filters by payment status, and clears the filter when the chip is tapped again', async () => {
    sales.list.mockResolvedValue({ items: [row], total: 1, page: 1, pageSize: 20 });
    const utils = renderWithStore(<SaleListScreen {...listProps()} />, memberState('ViewSales'));
    await utils.findByTestId('sale-11');
    fireEvent.press(utils.getByTestId('sale-filter-Unpaid'));
    await waitFor(() => expect(sales.list).toHaveBeenLastCalledWith(7, expect.objectContaining({ paymentStatus: 'Unpaid', page: 1 })));
    fireEvent.press(utils.getByTestId('sale-filter-Unpaid'));
    await waitFor(() => expect(sales.list).toHaveBeenLastCalledWith(7, expect.not.objectContaining({ paymentStatus: expect.anything() })));
  });

  it('asks the server for the chosen date window together with the payment status', async () => {
    sales.list.mockResolvedValue({ items: [row], total: 1, page: 1, pageSize: 20 });
    const utils = renderWithStore(<SaleListScreen {...listProps()} />, memberState('ViewSales'));
    await utils.findByTestId('sale-11');
    fireEvent.press(utils.getByTestId('sale-filter-Unpaid'));
    fireEvent.press(utils.getByTestId('sale-range-month'));
    await waitFor(() => expect(sales.list).toHaveBeenLastCalledWith(7, expect.objectContaining({ paymentStatus: 'Unpaid', ...rangeForPreset('month'), page: 1 })));
    fireEvent.press(utils.getByTestId('sale-range-all'));
    await waitFor(() => expect(sales.list).toHaveBeenLastCalledWith(7, expect.not.objectContaining({ from: expect.anything() })));
  });

  it('shows the empty state, and a different message when a filter finds nothing', async () => {
    sales.list.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });
    const utils = renderWithStore(<SaleListScreen {...listProps()} />, memberState('ViewSales'));
    expect(await utils.findByText('No sales yet')).toBeTruthy();
    fireEvent.press(utils.getByTestId('sale-filter-Paid'));
    expect(await utils.findByText('No sale matches your search.')).toBeTruthy();
  });

  it('shows an error with retry when the first load fails', async () => {
    sales.list.mockRejectedValueOnce(new ApiError({ message: 'Server is down', status: 500 }));
    sales.list.mockResolvedValueOnce({ items: [row], total: 1, page: 1, pageSize: 20 });
    const utils = renderWithStore(<SaleListScreen {...listProps()} />, memberState('ViewSales'));
    expect(await utils.findByTestId('error-state')).toBeTruthy();
    fireEvent.press(utils.getByText('Try again'));
    expect(await utils.findByTestId('sale-11')).toBeTruthy();
  });
});

describe('SaleDetailScreen', () => {
  it('shows the lines and the server totals', async () => {
    sales.get.mockResolvedValue(order);
    const utils = renderWithStore(<SaleDetailScreen {...detailProps()} />, memberState('ViewSales'));
    expect(await utils.findByTestId('sale-summary')).toBeTruthy();
    expect(utils.getByText('Ravi Kumar')).toBeTruthy();
    expect(utils.getByTestId('sale-item-1')).toBeTruthy();
    expect(utils.getByText('2.5 kg × ₹440.00 − ₹100.00 · GST 18%')).toBeTruthy();
    expect(utils.getByTestId('sale-final').props.children).toBe('₹1,180.00');
    expect(utils.getByTestId('sale-outstanding').props.children).toBe('₹680.00');
    expect(utils.queryByText('Refund due')).toBeNull();
  });

  it('shows the return figures only when something was returned', async () => {
    sales.get.mockResolvedValue({ ...order, returnedAmount: 236, netAmount: 944, refundDue: 0 });
    const utils = renderWithStore(<SaleDetailScreen {...detailProps()} />, memberState('ViewSales'));
    expect(await utils.findByText('Returned')).toBeTruthy();
    expect(utils.getByText('₹944.00')).toBeTruthy();
  });

  it('does not request the sale without ViewSales', async () => {
    businesses.myPermissions.mockResolvedValue(perms());
    const utils = renderWithStore(<SaleDetailScreen {...detailProps()} />, memberState());
    expect(await utils.findByText('You do not have access to sales in this business.')).toBeTruthy();
    await settle();
    expect(sales.get).not.toHaveBeenCalled();
  });

  it('says so when the sale does not exist', async () => {
    sales.get.mockRejectedValue(new ApiError({ message: 'Not found', status: 404 }));
    const utils = renderWithStore(<SaleDetailScreen {...detailProps()} />, memberState('ViewSales'));
    expect(await utils.findByText('This sale could not be found.')).toBeTruthy();
  });

  it('offers Edit and Delete only when the server says the sale can be changed', async () => {
    sales.get.mockResolvedValue({ ...order, canEdit: false, canDelete: false });
    const utils = renderWithStore(<SaleDetailScreen {...detailProps()} />, memberState('ViewSales'));
    await utils.findByTestId('sale-summary');
    expect(utils.queryByTestId('sale-edit')).toBeNull();
    expect(utils.queryByTestId('sale-delete')).toBeNull();
  });

  it('opens the editor from Edit', async () => {
    sales.get.mockResolvedValue(order);
    const navigate = jest.fn();
    const utils = renderWithStore(<SaleDetailScreen {...detailProps({ navigate })} />, memberState('ViewSales'));
    fireEvent.press(await utils.findByTestId('sale-edit'));
    expect(navigate).toHaveBeenCalledWith('SaleForm', { businessId: 7, saleId: 11 });
  });

  it('confirms before deleting, then goes back', async () => {
    sales.get.mockResolvedValue(order);
    sales.remove.mockResolvedValue(undefined);
    const goBack = jest.fn();
    const utils = renderWithStore(<SaleDetailScreen {...detailProps({ goBack })} />, memberState('ViewSales'));
    fireEvent.press(await utils.findByTestId('sale-delete'));
    expect(sales.remove).not.toHaveBeenCalled();
    fireEvent.press(utils.getAllByText('Delete sale').slice(-1)[0]);
    await waitFor(() => expect(sales.remove).toHaveBeenCalledWith(7, 11));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('shows the server message and stays when delete is refused', async () => {
    sales.get.mockResolvedValue(order);
    sales.remove.mockRejectedValue(new ApiError({ message: 'This sale has payments. Reverse them before deleting the sale.', status: 409 }));
    const goBack = jest.fn();
    const utils = renderWithStore(<SaleDetailScreen {...detailProps({ goBack })} />, memberState('ViewSales'));
    fireEvent.press(await utils.findByTestId('sale-delete'));
    fireEvent.press(utils.getAllByText('Delete sale').slice(-1)[0]);
    expect(await utils.findByText('This sale has payments. Reverse them before deleting the sale.')).toBeTruthy();
    expect(goBack).not.toHaveBeenCalled();
  });

  it('opens the payment history only for a member who may view payments', async () => {
    sales.get.mockResolvedValue(order);
    businesses.myPermissions.mockResolvedValue(perms('ViewSales', 'ViewPayments'));
    const navigate = jest.fn();
    const utils = renderWithStore(<SaleDetailScreen {...detailProps({ navigate })} />, memberState('ViewSales', 'ViewPayments'));
    fireEvent.press(await utils.findByTestId('open-payments'));
    expect(navigate).toHaveBeenCalledWith('PaymentList', { businessId: 7, saleId: 11 });
  });

  it('hides the payments entry without ViewPayments', async () => {
    sales.get.mockResolvedValue(order);
    const utils = renderWithStore(<SaleDetailScreen {...detailProps()} />, memberState('ViewSales'));
    await utils.findByTestId('sale-summary');
    expect(utils.queryByTestId('open-payments')).toBeNull();
  });
});
