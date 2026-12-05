import React from 'react';
import { act, fireEvent, waitFor, within } from '@testing-library/react-native';
import { AuditLogScreen } from '../../src/screens/Audit/AuditLogScreen';
import { ProfileScreen } from '../../src/screens/Profile/ProfileScreen';
import { auditService } from '../../src/services/auditService';
import type { AuditLogEntry } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/auditService');
const service = auditService as jest.Mocked<typeof auditService>;
const entry = (id: number, over: Partial<AuditLogEntry> = {}): AuditLogEntry => ({ id, occurredAt: '2026-12-05T09:35:00Z', userId: 1, userName: 'Site Admin', businessId: 7, entityName: 'SalesOrder', entityId: 11, action: 'Create', oldValues: null, newValues: '{"total":1180}', ipAddress: '10.0.0.5', ...over });
const page = (items: AuditLogEntry[], total = items.length) => ({ items, total, page: 1, pageSize: 30 });

beforeEach(() => resetMocks(service));

describe('AuditLogScreen', () => {
  it('shows who did what and when, in India time', async () => {
    service.list.mockResolvedValue(page([entry(1), entry(2, { action: 'Delete', userName: null, entityName: 'Expense', businessId: null })]));
    const utils = renderWithStore(<AuditLogScreen />, stateFor(adminUser));
    const first = await utils.findByTestId('audit-1');
    expect(within(first).getByText('SalesOrder #11')).toBeTruthy();
    expect(within(first).getByText('5 Dec 2026, 3:05 pm')).toBeTruthy();
    expect(within(first).getByText('By Site Admin · Business 7')).toBeTruthy();
    expect(within(first).getByText('Created')).toBeTruthy();
    const second = utils.getByTestId('audit-2');
    expect(within(second).getByText('By System')).toBeTruthy();
    expect(within(second).getByText('Deleted')).toBeTruthy();
  });

  it('expands an entry to show its recorded values', async () => {
    service.list.mockResolvedValue(page([entry(1, { oldValues: '{"total":1000}' }), entry(2, { newValues: null })]));
    const utils = renderWithStore(<AuditLogScreen />, stateFor(adminUser));
    await utils.findByTestId('audit-1');
    expect(utils.queryByTestId('audit-details-1')).toBeNull();
    fireEvent.press(utils.getByTestId('audit-toggle-1'));
    expect(utils.getByTestId('audit-new-1').props.children).toBe('{\n  "total": 1180\n}');
    expect(utils.getByTestId('audit-old-1').props.children).toBe('{\n  "total": 1000\n}');
    expect(utils.getByText('From 10.0.0.5')).toBeTruthy();
    fireEvent.press(utils.getByTestId('audit-toggle-2'));
    expect(utils.getByText('No details were recorded for this entry.')).toBeTruthy();
    fireEvent.press(utils.getByTestId('audit-toggle-1'));
    expect(utils.queryByTestId('audit-details-1')).toBeNull();
  });

  it('asks the server for the chosen action, and clears it again', async () => {
    service.list.mockResolvedValue(page([entry(1)]));
    const utils = renderWithStore(<AuditLogScreen />, stateFor(adminUser));
    await utils.findByTestId('audit-1');
    fireEvent.press(utils.getByTestId('audit-action-Delete'));
    await waitFor(() => expect(service.list).toHaveBeenLastCalledWith(expect.objectContaining({ action: 'Delete', page: 1 })));
    fireEvent.press(utils.getByTestId('audit-action-all'));
    await waitFor(() => expect(service.list).toHaveBeenLastCalledWith(expect.not.objectContaining({ action: 'Delete' })));
  });

  it('sends a date filter only once it is a complete real date', async () => {
    service.list.mockResolvedValue(page([entry(1)]));
    const utils = renderWithStore(<AuditLogScreen />, stateFor(adminUser));
    await utils.findByTestId('audit-1');
    const calls = service.list.mock.calls.length;
    fireEvent.changeText(utils.getByTestId('audit-from'), '2026-12');
    await act(async () => {});
    expect(service.list.mock.calls.length).toBe(calls);
    fireEvent.changeText(utils.getByTestId('audit-from'), '2026-12-01');
    await waitFor(() => expect(service.list).toHaveBeenLastCalledWith(expect.objectContaining({ from: '2026-12-01' })));
  });

  it('is Admin only and makes no request for a member', () => {
    const utils = renderWithStore(<AuditLogScreen />, stateFor(memberUser));
    expect(utils.getByText('Only the Admin can view the audit log.')).toBeTruthy();
    expect(service.list).not.toHaveBeenCalled();
  });

  it('shows an empty state, and an error with retry', async () => {
    service.list.mockResolvedValueOnce(page([]));
    const empty = renderWithStore(<AuditLogScreen />, stateFor(adminUser));
    expect(await empty.findByText('No entries')).toBeTruthy();
    empty.unmount();
    service.list.mockRejectedValueOnce(new ApiError({ message: 'Server down', status: 500 }));
    const failed = renderWithStore(<AuditLogScreen />, stateFor(adminUser));
    expect(await failed.findByText('Server down')).toBeTruthy();
  });
});

describe('ProfileScreen audit entry', () => {
  it('shows the Audit log button to the Admin only', () => {
    const navigate = jest.fn();
    const admin = renderWithStore(<ProfileScreen navigation={{ navigate } as never} route={{ key: 'p', name: 'ProfileHome' } as never} />, stateFor(adminUser));
    fireEvent.press(admin.getByTestId('audit-log-button'));
    expect(navigate).toHaveBeenCalledWith('AuditLog');
    admin.unmount();
    const member = renderWithStore(<ProfileScreen navigation={{ navigate } as never} route={{ key: 'p', name: 'ProfileHome' } as never} />, stateFor(memberUser));
    expect(member.queryByTestId('audit-log-button')).toBeNull();
  });
});
