import { fetchAuditLogs } from '../../src/store/actions/auditActions';
import { logout } from '../../src/store/actions/authActions';
import { createAppStore } from '../../src/store/store';
import { auditService } from '../../src/services/auditService';
import type { AuditLogEntry } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { resetMocks } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/auditService');
const service = auditService as jest.Mocked<typeof auditService>;
const row = (id: number): AuditLogEntry => ({ id, occurredAt: '2026-12-05T09:35:00Z', userId: 1, userName: 'Site Admin', businessId: 7, entityName: 'SalesOrder', entityId: id, action: 'Create', oldValues: null, newValues: '{"x":1}', ipAddress: null });

describe('audit slice', () => {
  beforeEach(() => resetMocks(service));

  it('replaces on page 1 and appends later pages without duplicates', async () => {
    const store = createAppStore();
    service.list.mockResolvedValueOnce({ items: [row(3), row(2)], total: 3, page: 1, pageSize: 2 });
    await store.dispatch(fetchAuditLogs({ page: 1, pageSize: 2 }));
    service.list.mockResolvedValueOnce({ items: [row(2), row(1)], total: 3, page: 2, pageSize: 2 });
    await store.dispatch(fetchAuditLogs({ page: 2, pageSize: 2 }));
    expect(store.getState().audit.items.map(i => i.id)).toEqual([3, 2, 1]);
    service.list.mockResolvedValueOnce({ items: [row(9)], total: 1, page: 1, pageSize: 2 });
    await store.dispatch(fetchAuditLogs({ action: 'Delete', page: 1, pageSize: 2 }));
    expect(store.getState().audit.items.map(i => i.id)).toEqual([9]);
  });

  it('ignores a slower response from an older filter', async () => {
    const store = createAppStore();
    let releaseOld: (v: { items: AuditLogEntry[]; total: number; page: number; pageSize: number }) => void = () => {};
    service.list.mockReturnValueOnce(new Promise(r => (releaseOld = r)));
    const older = store.dispatch(fetchAuditLogs({ action: 'Create', page: 1 }));
    service.list.mockResolvedValueOnce({ items: [row(5)], total: 1, page: 1, pageSize: 30 });
    await store.dispatch(fetchAuditLogs({ action: 'Delete', page: 1 }));
    releaseOld({ items: [row(1), row(2)], total: 2, page: 1, pageSize: 30 });
    await older;
    expect(store.getState().audit.items.map(i => i.id)).toEqual([5]);
    expect(store.getState().audit.status).toBe('succeeded');
  });

  it('keeps a failed load as an error and clears on sign-out', async () => {
    const store = createAppStore();
    service.list.mockRejectedValueOnce(new ApiError({ message: 'Forbidden', status: 403 }));
    await store.dispatch(fetchAuditLogs({}));
    expect(store.getState().audit.status).toBe('failed');
    expect(store.getState().audit.error?.status).toBe(403);
    service.list.mockResolvedValueOnce({ items: [row(1)], total: 1, page: 1, pageSize: 30 });
    await store.dispatch(fetchAuditLogs({}));
    await store.dispatch(logout.fulfilled(undefined, 'r'));
    expect(store.getState().audit.items).toEqual([]);
    expect(store.getState().audit.status).toBe('idle');
  });
});
