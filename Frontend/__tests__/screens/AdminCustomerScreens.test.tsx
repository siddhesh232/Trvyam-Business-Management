import React from 'react';
import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { AdminCustomerFormScreen } from '../../src/screens/Customers/AdminCustomerFormScreen';
import { AllCustomersScreen } from '../../src/screens/Customers/AllCustomersScreen';
import { businessService } from '../../src/services/businessService';
import { customerService } from '../../src/services/customerService';
import { initialBusinessState } from '../../src/store/reducers/businessReducer';
import { initialCustomerState } from '../../src/store/reducers/customerReducer';
import { fetchAllCustomers, updateAnyCustomer } from '../../src/store/actions/customerActions';
import { createAppStore } from '../../src/store/store';
import type { Customer } from '../../src/types/api';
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

const ravi: Customer = { id: 5, mobile: '9876543210', name: 'Ravi Kumar', address: '12 Market Rd', stateCode: '27', gstin: null, createdAt: '2026-11-01T00:00:00Z', businessIds: [7, 8] };
const loner: Customer = { ...ravi, id: 6, name: 'No Tags', mobile: '9123456780', businessIds: [] };
const shops = [{ id: 7, name: 'Shree Traders', isActive: true, memberCount: 1 }, { id: 8, name: 'Corner Shop', isActive: true, memberCount: 0 }];
const settle = () => act(async () => {});
const withAll = (items: Customer[]) => ({
  ...stateFor(adminUser),
  business: { ...initialBusinessState, items: shops, total: 2 },
  customer: { ...initialCustomerState, all: { items, total: items.length, page: 1, status: 'succeeded' as const, error: null } },
});

describe('AllCustomersScreen', () => {
  beforeEach(() => {
    resetMocks(customers, businesses);
    businesses.list.mockResolvedValue({ items: shops, total: 2, page: 1, pageSize: 100 });
  });
  const props = (navigate = jest.fn()) => ({ route: { key: 'a', name: 'AllCustomers' } as never, navigation: { navigate } as never });

  it('lists every customer with the businesses they are tagged to and opens the editor', async () => {
    customers.listAll.mockResolvedValue({ items: [ravi, loner], total: 2, page: 1, pageSize: 20 });
    const navigate = jest.fn();
    const utils = renderWithStore(<AllCustomersScreen {...props(navigate)} />, stateFor(adminUser));
    expect(await utils.findByTestId('all-customer-5')).toBeTruthy();
    expect(await utils.findByText('In: Shree Traders, Corner Shop')).toBeTruthy();
    expect(utils.getByText('Not linked to any business')).toBeTruthy();
    fireEvent.press(utils.getByTestId('all-customer-5'));
    expect(navigate).toHaveBeenCalledWith('AdminCustomerForm', { customerId: 5 });
  });

  it('shows an empty state and a friendly error', async () => {
    customers.listAll.mockResolvedValueOnce({ items: [], total: 0, page: 1, pageSize: 20 });
    const a = renderWithStore(<AllCustomersScreen {...props()} />, stateFor(adminUser));
    expect(await a.findByText('No customers yet')).toBeTruthy();
    a.unmount();
    customers.listAll.mockRejectedValueOnce(new ApiError({ message: 'Server is down', status: 500 }));
    const b = renderWithStore(<AllCustomersScreen {...props()} />, stateFor(adminUser));
    expect(await b.findByText('Server is down')).toBeTruthy();
  });

  it('never calls the API for a non-Admin', async () => {
    const utils = renderWithStore(<AllCustomersScreen {...props()} />, stateFor(memberUser));
    expect(await utils.findByText('Only the Admin can see every customer.')).toBeTruthy();
    await settle();
    expect(customers.listAll).not.toHaveBeenCalled();
    expect(businesses.list).not.toHaveBeenCalled();
  });
});

describe('AdminCustomerFormScreen', () => {
  beforeEach(() => resetMocks(customers, businesses));
  const props = (customerId: number, goBack = jest.fn()) => ({ route: { key: 'f', name: 'AdminCustomerForm', params: { customerId } } as never, navigation: { goBack } as never });

  it('edits any customer: mobile fixed, only details sent', async () => {
    customers.updateAny.mockResolvedValue({ ...ravi, name: 'Ravi K' });
    const goBack = jest.fn();
    const utils = renderWithStore(<AdminCustomerFormScreen {...props(5, goBack)} />, withAll([ravi]));
    await settle();
    expect(utils.queryByTestId('input-mobile')).toBeNull();
    expect(utils.getByTestId('input-name').props.value).toBe('Ravi Kumar');
    fireEvent.changeText(utils.getByTestId('input-name'), 'Ravi K');
    fireEvent.press(utils.getByTestId('customer-save'));
    await waitFor(() => expect(customers.updateAny).toHaveBeenCalledWith(5, { name: 'Ravi K', address: '12 Market Rd', stateCode: '27', gstin: null, dateOfBirth: null }));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('blocks an empty name and shows server field errors', async () => {
    customers.updateAny.mockRejectedValue(new ApiError({ message: 'Invalid', status: 422, fieldErrors: { Gstin: ['GSTIN check digit is invalid.'] } }));
    const utils = renderWithStore(<AdminCustomerFormScreen {...props(5)} />, withAll([ravi]));
    await settle();
    fireEvent.changeText(utils.getByTestId('input-name'), '');
    fireEvent.press(utils.getByTestId('customer-save'));
    expect(await utils.findByTestId('error-name')).toBeTruthy();
    expect(customers.updateAny).not.toHaveBeenCalled();
    fireEvent.changeText(utils.getByTestId('input-name'), 'Ravi');
    fireEvent.changeText(utils.getByTestId('input-gstin'), '27ABCDE1234F1Z5');
    fireEvent.press(utils.getByTestId('customer-save'));
    expect(await utils.findByText('GSTIN check digit is invalid.')).toBeTruthy();
  });

  it('shows a message for an unknown customer and is closed to non-Admins', async () => {
    const missing = renderWithStore(<AdminCustomerFormScreen {...props(99)} />, withAll([ravi]));
    expect(missing.getByText('This customer is no longer available.')).toBeTruthy();
    missing.unmount();
    const member = renderWithStore(<AdminCustomerFormScreen {...props(5)} />, { ...stateFor(memberUser), customer: withAll([ravi]).customer });
    expect(member.getByText('Only the Admin can see every customer.')).toBeTruthy();
    expect(member.queryByTestId('customer-save')).toBeNull();
  });
});

describe('global customer state', () => {
  beforeEach(() => resetMocks(customers));

  it('pages the global list and keeps business lists in sync after an admin edit', async () => {
    const store = createAppStore();
    customers.listAll.mockResolvedValueOnce({ items: [ravi], total: 2, page: 1, pageSize: 1 });
    await store.dispatch(fetchAllCustomers({ page: 1 }));
    customers.listAll.mockResolvedValueOnce({ items: [ravi, loner], total: 2, page: 2, pageSize: 1 });
    await store.dispatch(fetchAllCustomers({ page: 2 }));
    expect(store.getState().customer.all?.items.map(c => c.id)).toEqual([5, 6]);
    customers.updateAny.mockResolvedValueOnce({ ...ravi, name: 'Renamed' });
    await store.dispatch(updateAnyCustomer({ id: 5, body: { name: 'Renamed', address: null, stateCode: null, gstin: null } }));
    expect(store.getState().customer.all?.items[0].name).toBe('Renamed');
  });
});
