import React from 'react';
import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { ReturnFormScreen } from '../../src/screens/Returns/ReturnFormScreen';
import { ReturnListScreen } from '../../src/screens/Returns/ReturnListScreen';
import { SaleDetailScreen } from '../../src/screens/Sales/SaleDetailScreen';
import { businessService } from '../../src/services/businessService';
import { returnService } from '../../src/services/returnService';
import { salesService } from '../../src/services/salesService';
import { initialBusinessState } from '../../src/store/reducers/businessReducer';
import type { MyPermissions, PermissionKey, SalesOrder, SalesReturn } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const { useEffect } = jest.requireActual('react');
  return { ...actual, useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('../../src/services/returnService');
jest.mock('../../src/services/salesService');
jest.mock('../../src/services/businessService');
const returns = returnService as jest.Mocked<typeof returnService>;
const sales = salesService as jest.Mocked<typeof salesService>;
const businesses = businessService as jest.Mocked<typeof businessService>;

const ret: SalesReturn = { id: 1, salesOrderId: 11, returnDate: '2026-12-02', taxableAmount: 200, gstAmount: 36, totalAmount: 236, reason: 'Damaged', status: 'Active', createdByName: 'Site Admin', createdAt: '2026-12-02T10:00:00Z', items: [{ salesOrderItemId: 1, productName: 'Steel Rod', quantity: 2, taxableAmount: 200, gstAmount: 36 }], creditNoteId: 4, creditNoteNumber: 'CN/26-27/0001' };
const order = {
  id: 11, businessId: 7, orderDate: '2026-11-20', customer: { id: 5, name: 'Ravi Kumar', mobile: '9876543210', gstin: null }, subtotal: 1100, discountAmount: 0, taxableAmount: 1000, gstAmount: 180, finalAmount: 1180, placeOfSupplyState: '27',
  totalReceived: 0, outstanding: 1180, paymentStatus: 'Unpaid', invoiceId: null, createdBy: 2, createdByName: 'Asha', createdAt: '2026-11-20T10:00:00Z',
  items: [{ id: 1, productId: 3, productName: 'Steel Rod', hsnCode: '7214', quantity: 5, unit: 'kg', unitPrice: 200, discountAmount: 0, gstRate: 18, taxableAmount: 1000, gstAmount: 180, totalAmount: 1180 }],
  canEdit: true, canDelete: true, returnedAmount: 0, netAmount: 1180, refundDue: 0,
} as SalesOrder;

const perms = (...granted: PermissionKey[]): MyPermissions => ({ businessId: 7, role: 'Member', permissions: Object.fromEntries(granted.map(p => [p, true])) as never });
const memberState = (...granted: PermissionKey[]) => ({ ...stateFor(memberUser), business: { ...initialBusinessState, permissionsByBusiness: { 7: perms(...granted) } } });
const listProps = (navigate = jest.fn()) => ({ route: { key: 'l', name: 'ReturnList', params: { businessId: 7, saleId: 11 } } as never, navigation: { navigate } as never });
const formProps = (nav: object = {}) => ({ route: { key: 'f', name: 'ReturnForm', params: { businessId: 7, saleId: 11 } } as never, navigation: nav as never });
const type = (u: ReturnType<typeof renderWithStore>, id: string, text: string) => fireEvent.changeText(u.getByTestId(id), text);
const settle = () => act(async () => {});

beforeEach(() => {
  resetMocks(returns, sales, businesses);
  businesses.myPermissions.mockResolvedValue(perms('ViewSales'));
  sales.get.mockResolvedValue(order);
});

describe('ReturnListScreen', () => {
  it('shows each return with the server amounts, reason and credit note', async () => {
    returns.list.mockResolvedValue([ret]);
    const utils = renderWithStore(<ReturnListScreen {...listProps()} />, memberState('ViewSales'));
    expect(await utils.findByTestId('return-1')).toBeTruthy();
    expect(utils.getByTestId('return-total-1').props.children).toBe('₹236.00');
    expect(utils.getByTestId('return-reason-1')).toBeTruthy();
    expect(utils.getByTestId('return-1-item-1')).toBeTruthy();
    expect(utils.getByTestId('return-credit-note-1')).toBeTruthy();
    expect(utils.getByText(/CN\/26-27\/0001/)).toBeTruthy();
  });

  it('offers Record return to the Admin only', async () => {
    returns.list.mockResolvedValue([]);
    const member = renderWithStore(<ReturnListScreen {...listProps()} />, memberState('ViewSales'));
    expect(await member.findByText('No returns yet')).toBeTruthy();
    expect(member.queryByTestId('add-return')).toBeNull();
    member.unmount();
    const navigate = jest.fn();
    const admin = renderWithStore(<ReturnListScreen {...listProps(navigate)} />, stateFor(adminUser));
    fireEvent.press(await admin.findByTestId('add-return'));
    expect(navigate).toHaveBeenCalledWith('ReturnForm', { businessId: 7, saleId: 11 });
  });

  it('makes no request without ViewSales, and shows a failure with retry', async () => {
    businesses.myPermissions.mockResolvedValue(perms());
    const locked = renderWithStore(<ReturnListScreen {...listProps()} />, memberState());
    await settle();
    expect(locked.getByText('You do not have access to this sale.')).toBeTruthy();
    expect(returns.list).not.toHaveBeenCalled();
    locked.unmount();
    businesses.myPermissions.mockResolvedValue(perms('ViewSales'));
    returns.list.mockRejectedValue(new ApiError({ message: 'Server down', status: 500 }));
    const failed = renderWithStore(<ReturnListScreen {...listProps()} />, memberState('ViewSales'));
    expect(await failed.findByText('Server down')).toBeTruthy();
  });
});

describe('ReturnFormScreen', () => {
  it('is Admin only and makes no request for a member', async () => {
    const utils = renderWithStore(<ReturnFormScreen {...formProps()} />, memberState('ViewSales'));
    await settle();
    expect(utils.getByText('Only the Admin can record a return.')).toBeTruthy();
    expect(sales.get).not.toHaveBeenCalled();
  });

  it('lists the sale lines and refuses to save with no quantity', async () => {
    const utils = renderWithStore(<ReturnFormScreen {...formProps()} />, stateFor(adminUser));
    expect(await utils.findByTestId('return-qty-1')).toBeTruthy();
    expect(utils.getByText('Steel Rod (Sold 5 kg)')).toBeTruthy();
    fireEvent.press(utils.getByTestId('return-save'));
    expect(utils.getByTestId('return-items-error')).toBeTruthy();
    expect(returns.create).not.toHaveBeenCalled();
  });

  it('sends only the lines with a quantity, then goes back', async () => {
    returns.create.mockResolvedValue(ret);
    const goBack = jest.fn();
    const utils = renderWithStore(<ReturnFormScreen {...formProps({ goBack })} />, stateFor(adminUser));
    await utils.findByTestId('return-qty-1');
    type(utils, 'return-date', '2026-12-02');
    type(utils, 'return-qty-1', '2');
    type(utils, 'return-reason', '  Damaged ');
    fireEvent.press(utils.getByTestId('return-save'));
    await waitFor(() => expect(returns.create).toHaveBeenCalledWith(7, 11, { returnDate: '2026-12-02', reason: 'Damaged', items: [{ salesOrderItemId: 1, quantity: 2 }] }));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it("shows the server's refusal on the form and stays", async () => {
    returns.create.mockRejectedValue(new ApiError({ message: "Cannot return 9 of 'Steel Rod': only 2 left to return.", status: 422 }));
    const goBack = jest.fn();
    const utils = renderWithStore(<ReturnFormScreen {...formProps({ goBack })} />, stateFor(adminUser));
    await utils.findByTestId('return-qty-1');
    type(utils, 'return-qty-1', '9');
    fireEvent.press(utils.getByTestId('return-save'));
    expect(await utils.findByText(/only 2 left to return/)).toBeTruthy();
    expect(goBack).not.toHaveBeenCalled();
  });

  it('puts a server date error under the date field', async () => {
    returns.create.mockRejectedValue(new ApiError({ message: 'Validation failed', status: 400, fieldErrors: { returnDate: ['Return date cannot be before the sale date.'] } }));
    const utils = renderWithStore(<ReturnFormScreen {...formProps()} />, stateFor(adminUser));
    await utils.findByTestId('return-qty-1');
    type(utils, 'return-qty-1', '1');
    fireEvent.press(utils.getByTestId('return-save'));
    expect(await utils.findByText('Return date cannot be before the sale date.')).toBeTruthy();
  });
});

describe('SaleDetailScreen returns entry', () => {
  it('opens the returns list', async () => {
    const navigate = jest.fn();
    const utils = renderWithStore(<SaleDetailScreen route={{ key: 'd', name: 'SaleDetail', params: { businessId: 7, saleId: 11 } } as never} navigation={{ navigate, goBack: jest.fn() } as never} />, memberState('ViewSales'));
    fireEvent.press(await utils.findByTestId('open-returns'));
    expect(navigate).toHaveBeenCalledWith('ReturnList', { businessId: 7, saleId: 11 });
  });
});
