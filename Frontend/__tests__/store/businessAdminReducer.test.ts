import { createBusiness, deleteBusiness, setBusinessMembers, updateBusiness } from '../../src/store/actions/businessAdminActions';
import { fetchBusinesses } from '../../src/store/actions/businessActions';
import { createAppStore } from '../../src/store/store';
import { businessAdminService } from '../../src/services/businessAdminService';
import { businessService } from '../../src/services/businessService';
import type { BusinessDetail } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { resetMocks } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/businessAdminService');
jest.mock('../../src/services/businessService');
const admin = businessAdminService as jest.Mocked<typeof businessAdminService>;
const reads = businessService as jest.Mocked<typeof businessService>;

const detail = (id: number, over: Partial<BusinessDetail> = {}): BusinessDetail => ({
  id, name: `Biz ${id}`, isActive: true, category: 'Retail', members: [{ userId: 2, name: 'Asha', username: 'asha', role: 'Member', assignedAt: '' }], ...over,
});
const body = { name: 'x', memberIds: [2], employeeIds: [] };

describe('business admin changes', () => {
  beforeEach(() => resetMocks(admin, reads));

  async function seeded() {
    const store = createAppStore();
    reads.list.mockResolvedValueOnce({ items: [{ id: 1, name: 'Biz 1', isActive: true, memberCount: 1 }], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchBusinesses());
    return store;
  }

  it('adds a created business to the list and caches its detail', async () => {
    const store = await seeded();
    admin.create.mockResolvedValueOnce(detail(9));
    await store.dispatch(createBusiness(body));
    const state = store.getState().business;
    expect(state.items[0]).toMatchObject({ id: 9, name: 'Biz 9', memberCount: 1 });
    expect(state.total).toBe(2);
    expect(state.details[9].name).toBe('Biz 9');
  });

  it('reflects an edit in both the list and the detail', async () => {
    const store = await seeded();
    admin.update.mockResolvedValueOnce(detail(1, { name: 'Renamed', isActive: false }));
    await store.dispatch(updateBusiness({ id: 1, body: { name: 'Renamed', isActive: false } }));
    expect(store.getState().business.items[0]).toMatchObject({ name: 'Renamed', isActive: false });
    expect(store.getState().business.details[1].name).toBe('Renamed');
  });

  it('updates the member count after the team changes', async () => {
    const store = await seeded();
    admin.setMembers.mockResolvedValueOnce(detail(1, { members: [
      { userId: 2, name: 'A', username: 'a', role: 'Member', assignedAt: '' }, { userId: 3, name: 'B', username: 'b', role: 'Employee', assignedAt: '' },
    ] }));
    await store.dispatch(setBusinessMembers({ id: 1, body: { memberIds: [2], employeeIds: [3] } }));
    expect(store.getState().business.items[0].memberCount).toBe(2);
  });

  it('removes a deleted business everywhere', async () => {
    const store = await seeded();
    admin.update.mockResolvedValueOnce(detail(1));
    await store.dispatch(updateBusiness({ id: 1, body: { name: 'x', isActive: true } }));
    admin.remove.mockResolvedValueOnce();
    await store.dispatch(deleteBusiness(1));
    const state = store.getState().business;
    expect(state.items).toHaveLength(0);
    expect(state.total).toBe(0);
    expect(state.details[1]).toBeUndefined();
  });

  it('keeps the list unchanged when a create is rejected', async () => {
    const store = await seeded();
    admin.create.mockRejectedValueOnce(new ApiError({ message: 'A business with this name already exists.', status: 409 }));
    const result = await store.dispatch(createBusiness(body));
    expect(createBusiness.rejected.match(result)).toBe(true);
    expect(store.getState().business.items).toHaveLength(1);
  });
});
