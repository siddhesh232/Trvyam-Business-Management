import React from 'react';
import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { CustomerFormScreen } from '../../src/screens/Customers/CustomerFormScreen';
import { CustomerListScreen } from '../../src/screens/Customers/CustomerListScreen';
import { businessService } from '../../src/services/businessService';
import { customerService } from '../../src/services/customerService';
import { initialBusinessState } from '../../src/store/reducers/businessReducer';
import { initialCustomerState } from '../../src/store/reducers/customerReducer';
import type { Customer, MyPermissions, PermissionKey } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const { useEffect } = jest.requireActual('react');
  return { ...actual, useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('../../src/services/customerService');
jest.mock('../../src/services/businessService');
const customers = customerService as jest.Mocked<typeof customerService>;
const businesses = businessService as jest.Mocked<typeof businessService>;

const ravi: Customer = { id: 5, mobile: '9876543210', name: 'Ravi Kumar', address: '12 Market Rd', stateCode: '27', gstin: null, createdAt: '2026-11-01T00:00:00Z', businessIds: [7] };
const perms = (...granted: PermissionKey[]): MyPermissions => ({ businessId: 7, role: 'Member', permissions: Object.fromEntries(granted.map(p => [p, true])) as never });
const memberState = (granted: PermissionKey[], items: Customer[] = []) => ({
  ...stateFor(memberUser),
  business: { ...initialBusinessState, permissionsByBusiness: { 7: perms(...granted) } },
  customer: { ...initialCustomerState, byBusiness: items.length ? { 7: { items, total: items.length, page: 1, status: 'succeeded' as const, error: null } } : initialCustomerState.byBusiness },
});
const settle = () => act(async () => {});
const fill = (utils: ReturnType<typeof renderWithStore>, values: Record<string, string>) => Object.entries(values).forEach(([n, t]) => fireEvent.changeText(utils.getByTestId(`input-${n}`), t));
const listProps = (navigate = jest.fn()) => ({ route: { key: 'l', name: 'CustomerList', params: { businessId: 7 } } as never, navigation: { navigate } as never });
const formProps = (params: object, goBack = jest.fn()) => ({ route: { key: 'f', name: 'CustomerForm', params: { businessId: 7, ...params } } as never, navigation: { goBack } as never });

describe('CustomerListScreen', () => {
  beforeEach(() => {
    resetMocks(customers, businesses);
    businesses.myPermissions.mockResolvedValue(perms()); // Admin passes every check regardless of what the server lists
  });

  it('lets an Admin search, add and open a customer', async () => {
    customers.list.mockResolvedValue({ items: [ravi], total: 1, page: 1, pageSize: 20 });
    const navigate = jest.fn();
    const utils = renderWithStore(<CustomerListScreen {...listProps(navigate)} />, stateFor(adminUser));
    expect(await utils.findByTestId('customer-5')).toBeTruthy();
    fireEvent.press(utils.getByTestId('customer-5'));
    expect(navigate).toHaveBeenCalledWith('CustomerForm', { businessId: 7, customerId: 5 });
    fireEvent.press(utils.getByTestId('add-customer'));
    expect(navigate).toHaveBeenCalledWith('CustomerForm', { businessId: 7 });
  });

  it('shows a view-only member the list without add, and does not open the editor', async () => {
    businesses.myPermissions.mockResolvedValue(perms('ViewCustomers'));
    customers.list.mockResolvedValue({ items: [ravi], total: 1, page: 1, pageSize: 20 });
    const navigate = jest.fn();
    const utils = renderWithStore(<CustomerListScreen {...listProps(navigate)} />, memberState(['ViewCustomers']));
    expect(await utils.findByTestId('customer-5')).toBeTruthy();
    expect(utils.queryByTestId('add-customer')).toBeNull();
    fireEvent.press(utils.getByTestId('customer-5'));
    expect(navigate).not.toHaveBeenCalled();
  });

  it('gives an add-only member just the Add button and never requests the list', async () => {
    businesses.myPermissions.mockResolvedValue(perms('AddCustomers'));
    const utils = renderWithStore(<CustomerListScreen {...listProps()} />, memberState(['AddCustomers']));
    expect(await utils.findByTestId('customers-add-only')).toBeTruthy();
    expect(utils.getByTestId('add-customer')).toBeTruthy();
    await settle();
    expect(customers.list).not.toHaveBeenCalled();
  });

  it('blocks a member with no customer permission', async () => {
    businesses.myPermissions.mockResolvedValue(perms('ViewBusiness'));
    const utils = renderWithStore(<CustomerListScreen {...listProps()} />, memberState(['ViewBusiness']));
    expect(await utils.findByText('You do not have access to customers in this business.')).toBeTruthy();
    await settle();
    expect(customers.list).not.toHaveBeenCalled();
  });

  it('shows an empty state and a friendly error', async () => {
    customers.list.mockResolvedValueOnce({ items: [], total: 0, page: 1, pageSize: 20 });
    const a = renderWithStore(<CustomerListScreen {...listProps()} />, stateFor(adminUser));
    expect(await a.findByText('No customers yet')).toBeTruthy();
    a.unmount();
    customers.list.mockRejectedValueOnce(new ApiError({ message: 'Server is down', status: 500 }));
    const b = renderWithStore(<CustomerListScreen {...listProps()} />, stateFor(adminUser));
    expect(await b.findByText('Server is down')).toBeTruthy();
  });
});

describe('CustomerFormScreen', () => {
  beforeEach(() => {
    resetMocks(customers, businesses);
    businesses.myPermissions.mockResolvedValue(perms()); // Admin passes every check regardless of what the server lists
  });

  it('adds a new customer through find-or-create and reports the outcome', async () => {
    customers.resolve.mockResolvedValue({ customer: ravi, created: true, newlyLinked: true });
    const goBack = jest.fn();
    const utils = renderWithStore(<CustomerFormScreen {...formProps({}, goBack)} />, stateFor(adminUser));
    await settle();
    fill(utils, { mobile: '98765 43210', name: 'Ravi Kumar', gstin: '27abcde1234f1z5' });
    fireEvent.press(utils.getByTestId('customer-save'));
    await waitFor(() => expect(customers.resolve).toHaveBeenCalledWith(7, { mobile: '98765 43210', name: 'Ravi Kumar', address: null, stateCode: null, gstin: '27ABCDE1234F1Z5', dateOfBirth: null }));
    expect(await utils.findByText('New customer added')).toBeTruthy();
    fireEvent.press(utils.getByTestId('customer-done'));
    expect(goBack).toHaveBeenCalled();
  });

  it('says so when an existing customer was linked, or was already in the business', async () => {
    customers.resolve.mockResolvedValueOnce({ customer: ravi, created: false, newlyLinked: true });
    const a = renderWithStore(<CustomerFormScreen {...formProps({})} />, stateFor(adminUser));
    await settle();
    fill(a, { mobile: '9876543210' });
    fireEvent.press(a.getByTestId('customer-save'));
    expect(await a.findByText('Existing customer added to this business')).toBeTruthy();
    a.unmount();

    customers.resolve.mockResolvedValueOnce({ customer: ravi, created: false, newlyLinked: false });
    const b = renderWithStore(<CustomerFormScreen {...formProps({})} />, stateFor(adminUser));
    await settle();
    fill(b, { mobile: '9876543210' });
    fireEvent.press(b.getByTestId('customer-save'));
    expect(await b.findByText('This customer is already in this business')).toBeTruthy();
  });

  it('blocks an invalid mobile or GSTIN without calling the API', async () => {
    const utils = renderWithStore(<CustomerFormScreen {...formProps({})} />, stateFor(adminUser));
    await settle();
    fill(utils, { mobile: '123', gstin: 'BAD' });
    fireEvent.press(utils.getByTestId('customer-save'));
    expect(await utils.findByTestId('error-mobile')).toBeTruthy();
    expect(utils.getByTestId('error-gstin')).toBeTruthy();
    expect(customers.resolve).not.toHaveBeenCalled();
  });

  it('shows the server rule that a brand-new number needs a name', async () => {
    customers.resolve.mockRejectedValue(new ApiError({ message: 'Invalid', status: 422, fieldErrors: { name: ['Customer name is required for a new customer.'] } }));
    const utils = renderWithStore(<CustomerFormScreen {...formProps({})} />, stateFor(adminUser));
    await settle();
    fill(utils, { mobile: '9876543210' });
    fireEvent.press(utils.getByTestId('customer-save'));
    expect(await utils.findByText('Customer name is required for a new customer.')).toBeTruthy();
  });

  it('edits an existing customer: the mobile is fixed and only details are sent', async () => {
    customers.update.mockResolvedValue({ ...ravi, name: 'Ravi K' });
    const goBack = jest.fn();
    const state = { ...stateFor(adminUser), customer: { ...initialCustomerState, byBusiness: { 7: { items: [ravi], total: 1, page: 1, status: 'succeeded' as const, error: null } } } };
    const utils = renderWithStore(<CustomerFormScreen {...formProps({ customerId: 5 }, goBack)} />, state);
    await settle();
    expect(utils.queryByTestId('input-mobile')).toBeNull();
    expect(utils.getByTestId('customer-mobile')).toBeTruthy();
    expect(utils.getByTestId('input-name').props.value).toBe('Ravi Kumar');
    fill(utils, { name: 'Ravi K' });
    fireEvent.press(utils.getByTestId('customer-save'));
    await waitFor(() => expect(customers.update).toHaveBeenCalledWith(7, 5, { name: 'Ravi K', address: '12 Market Rd', stateCode: '27', gstin: null, dateOfBirth: null }));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('refuses a member without the needed permission', async () => {
    businesses.myPermissions.mockResolvedValue(perms('ViewCustomers'));
    const add = renderWithStore(<CustomerFormScreen {...formProps({})} />, memberState(['ViewCustomers']));
    expect(add.getByText('You do not have access to customers in this business.')).toBeTruthy();
    expect(add.queryByTestId('customer-save')).toBeNull();
    add.unmount();
    const edit = renderWithStore(<CustomerFormScreen {...formProps({ customerId: 5 })} />, memberState(['ViewCustomers', 'AddCustomers'], [ravi]));
    expect(edit.getByText('You do not have access to customers in this business.')).toBeTruthy();
  });
});
