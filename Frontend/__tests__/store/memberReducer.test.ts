import { createMember, deleteMember, fetchMembers, setMemberPassword, updateMember } from '../../src/store/actions/memberActions';
import { logout } from '../../src/store/actions/authActions';
import { createAppStore } from '../../src/store/store';
import { memberService } from '../../src/services/memberService';
import type { Member } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { resetMocks } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/memberService');
const service = memberService as jest.Mocked<typeof memberService>;
const make = (id: number, over: Partial<Member> = {}): Member => ({ id, name: `User ${id}`, username: `u${id}`, role: 'Member', mobile: '9876543210', isActive: true, businessIds: [], ...over });

describe('member slice', () => {
  beforeEach(() => resetMocks(service));

  it('pages and de-duplicates', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [make(1), make(2)], total: 3, page: 1, pageSize: 2 });
    await store.dispatch(fetchMembers({ page: 1 }));
    service.list.mockResolvedValueOnce({ items: [make(2), make(3)], total: 3, page: 2, pageSize: 2 });
    await store.dispatch(fetchMembers({ page: 2 }));
    expect(store.getState().member.items.map(m => m.id)).toEqual([1, 2, 3]);
  });

  it('adds, updates and removes members in the list', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [make(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchMembers());
    service.create.mockResolvedValueOnce(make(2));
    await store.dispatch(createMember({ role: 'Member', name: 'x', username: 'xyz', mobile: '9876543210', password: 'Secret12345', businessIds: [] }));
    expect(store.getState().member.items.map(m => m.id)).toEqual([2, 1]);

    service.update.mockResolvedValueOnce(make(1, { isActive: false }));
    await store.dispatch(updateMember({ id: 1, body: { name: 'x', mobile: '9876543210', isActive: false, businessIds: [] } }));
    expect(store.getState().member.items.find(m => m.id === 1)?.isActive).toBe(false);

    service.remove.mockResolvedValueOnce();
    await store.dispatch(deleteMember(2));
    expect(store.getState().member.items.map(m => m.id)).toEqual([1]);
    expect(store.getState().member.total).toBe(1);
  });

  it('surfaces a rejected create with its field errors', async () => {
    const store = createAppStore();
    service.create.mockRejectedValueOnce(new ApiError({ message: 'Conflict', status: 409, fieldErrors: { Username: ['Already taken'] } }));
    const result = await store.dispatch(createMember({ role: 'Member', name: 'x', username: 'xyz', mobile: '9876543210', password: 'Secret12345', businessIds: [] }));
    expect(result.payload).toMatchObject({ status: 409, fieldErrors: { Username: ['Already taken'] } });
  });

  it('never stores the password it sends', async () => {
    const store = createAppStore();
    service.setPassword.mockResolvedValueOnce();
    await store.dispatch(setMemberPassword({ id: 1, newPassword: 'Another12345' }));
    expect(service.setPassword).toHaveBeenCalledWith(1, 'Another12345');
    expect(JSON.stringify(store.getState())).not.toContain('Another12345');
  });

  it('forgets members on sign-out', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [make(1)], total: 1, page: 1, pageSize: 20 });
    await store.dispatch(fetchMembers());
    store.dispatch({ type: logout.fulfilled.type });
    expect(store.getState().member.items).toEqual([]);
  });
});
