import { logout } from '../../src/store/actions/authActions';
import { fetchCustomers, resolveCustomer, updateCustomer } from '../../src/store/actions/customerActions';
import { createAppStore } from '../../src/store/store';
import { customerService } from '../../src/services/customerService';
import type { Customer } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { resetMocks } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/customerService');
const service = customerService as jest.Mocked<typeof customerService>;
const make = (id: number, over: Partial<Customer> = {}): Customer => ({ id, mobile: `98765432${id}0`, name: `C${id}`, createdAt: '2026-11-01T00:00:00Z', businessIds: [7], ...over });
const request = { mobile: '9876543210', name: null, address: null, stateCode: null, gstin: null };

describe('customer slice', () => {
  beforeEach(() => resetMocks(service));

  it('pages and de-duplicates per business', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [make(1), make(2)], total: 3, page: 1, pageSize: 2 });
    await store.dispatch(fetchCustomers({ businessId: 7, page: 1 }));
    service.list.mockResolvedValueOnce({ items: [make(2), make(3)], total: 3, page: 2, pageSize: 2 });
    await store.dispatch(fetchCustomers({ businessId: 7, page: 2 }));
    service.list.mockResolvedValueOnce({ items: [make(9)], total: 1, page: 1, pageSize: 2 });
    await store.dispatch(fetchCustomers({ businessId: 8 }));
    expect(store.getState().customer.byBusiness[7].items.map(c => c.id)).toEqual([1, 2, 3]);
    expect(store.getState().customer.byBusiness[8].items.map(c => c.id)).toEqual([9]);
  });

  it('adds a newly linked customer to a loaded list, and never duplicates one that is already there', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [make(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchCustomers({ businessId: 7 }));
    service.resolve.mockResolvedValueOnce({ customer: make(2), created: true, newlyLinked: true });
    await store.dispatch(resolveCustomer({ businessId: 7, body: request }));
    expect(store.getState().customer.byBusiness[7].items.map(c => c.id)).toEqual([2, 1]);
    expect(store.getState().customer.byBusiness[7].total).toBe(2);

    service.resolve.mockResolvedValueOnce({ customer: make(2, { name: 'Renamed' }), created: false, newlyLinked: false });
    await store.dispatch(resolveCustomer({ businessId: 7, body: request }));
    expect(store.getState().customer.byBusiness[7].items.map(c => c.id)).toEqual([2, 1]);
    expect(store.getState().customer.byBusiness[7].total).toBe(2);
  });

  it('refreshes an edited (shared) customer in every loaded business list', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [make(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchCustomers({ businessId: 7 }));
    service.list.mockResolvedValueOnce({ items: [make(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchCustomers({ businessId: 8 }));
    service.update.mockResolvedValueOnce(make(1, { name: 'New Name' }));
    await store.dispatch(updateCustomer({ businessId: 7, id: 1, body: { name: 'New Name', address: null, stateCode: null, gstin: null } }));
    expect(store.getState().customer.byBusiness[7].items[0].name).toBe('New Name');
    expect(store.getState().customer.byBusiness[8].items[0].name).toBe('New Name');
  });

  it('keeps the message of a failed load and the field errors of a failed resolve', async () => {
    const store = createAppStore();
    service.list.mockRejectedValueOnce(new ApiError({ message: 'Server is down', status: 500 }));
    await store.dispatch(fetchCustomers({ businessId: 7 }));
    expect(store.getState().customer.byBusiness[7]).toMatchObject({ status: 'failed', error: { message: 'Server is down' } });

    service.resolve.mockRejectedValueOnce(new ApiError({ message: 'Invalid', status: 422, fieldErrors: { name: ['Customer name is required for a new customer.'] } }));
    const result = await store.dispatch(resolveCustomer({ businessId: 7, body: request }));
    expect(resolveCustomer.rejected.match(result) && result.payload?.fieldErrors).toEqual({ name: ['Customer name is required for a new customer.'] });
  });

  it('forgets everything on sign-out', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [make(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchCustomers({ businessId: 7 }));
    await store.dispatch({ type: logout.fulfilled.type });
    expect(store.getState().customer.byBusiness).toEqual({});
  });
});
