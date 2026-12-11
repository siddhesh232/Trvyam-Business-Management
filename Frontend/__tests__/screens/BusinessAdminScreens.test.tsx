import React from 'react';
import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { BusinessFormScreen } from '../../src/screens/BusinessAdmin/BusinessFormScreen';
import { BusinessTeamScreen } from '../../src/screens/BusinessAdmin/BusinessTeamScreen';
import { MemberPermissionsScreen } from '../../src/screens/BusinessAdmin/MemberPermissionsScreen';
import { launchImageLibrary } from 'react-native-image-picker';
import { businessAdminService } from '../../src/services/businessAdminService';
import { businessImageService } from '../../src/services/businessImageService';
import { memberService } from '../../src/services/memberService';
import { initialBusinessState } from '../../src/store/reducers/businessReducer';
import { initialMemberState } from '../../src/store/reducers/memberReducer';
import type { BusinessDetail, Member } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { emptyPermissions } from '../../src/utils/permissions';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/businessAdminService');
jest.mock('../../src/services/memberService');
jest.mock('../../src/services/businessImageService');
const admin = businessAdminService as jest.Mocked<typeof businessAdminService>;
const members = memberService as jest.Mocked<typeof memberService>;

const person = (id: number, name: string, role: 'Member' | 'Employee', over: Partial<Member> = {}): Member => ({ id, name, username: name.toLowerCase(), role, mobile: '9876543210', isActive: true, businessIds: [], ...over });
const people = [person(2, 'Asha', 'Member'), person(3, 'Ravi', 'Employee'), person(4, 'Meena', 'Member', { isActive: false })];
const detail: BusinessDetail = {
  id: 7, name: 'Shree Traders', description: 'Wholesale', gstNumber: '27AAPFU0939F1ZV', category: 'Retail', logoUrl: 'https://x.test/l.png', addressLine: 'Pune', stateCode: '27', isActive: true,
  members: [{ userId: 2, name: 'Asha', username: 'asha', role: 'Member', assignedAt: '' }, { userId: 3, name: 'Ravi', username: 'ravi', role: 'Employee', assignedAt: '' }],
};
const stateWith = (withDetail: boolean) => {
  const details: Record<number, BusinessDetail> = withDetail ? { 7: detail } : {};
  return {
  ...stateFor(adminUser),
  member: { ...initialMemberState, items: people, total: people.length, page: 1, status: 'succeeded' as const },
  business: { ...initialBusinessState, details },
  };
};
const settle = () => act(async () => {});
const fill = (utils: ReturnType<typeof renderWithStore>, values: Record<string, string>) => Object.entries(values).forEach(([n, t]) => fireEvent.changeText(utils.getByTestId(`input-${n}`), t));
const formRoute = (params: object) => ({ key: 'f', name: 'BusinessForm', params }) as never;

describe('BusinessFormScreen', () => {
  beforeEach(() => {
    resetMocks(admin, members);
    members.list.mockResolvedValue({ items: people, total: 3, page: 1, pageSize: 100 });
  });

  it('creates a business with its first team and offers only active people', async () => {
    admin.create.mockResolvedValue(detail);
    const goBack = jest.fn();
    const utils = renderWithStore(<BusinessFormScreen route={formRoute({})} navigation={{ goBack } as never} />, stateWith(false));
    await settle();
    expect(utils.queryByTestId('team-member-4')).toBeNull(); // inactive Meena is not offered
    fill(utils, { name: 'New Shop', gstNumber: '27aapfu0939f1zv' });
    fireEvent.press(utils.getByTestId('team-member-2'));
    fireEvent.press(utils.getByTestId('team-employee-3'));
    fireEvent.press(utils.getByTestId('business-save'));

    await waitFor(() => expect(admin.create).toHaveBeenCalledWith({
      name: 'New Shop', category: null, description: null, gstNumber: '27AAPFU0939F1ZV', stateCode: null, addressLine: null, phone: null, email: null, logoUrl: null, memberIds: [2], employeeIds: [3],
    }));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('saves phone and email and uploads the chosen logo and signature after the business is created', async () => {
    admin.create.mockResolvedValue({ ...detail, id: 11 });
    const images = businessImageService as jest.Mocked<typeof businessImageService>;
    images.upload.mockResolvedValue(undefined);
    const picker = launchImageLibrary as jest.Mock;
    picker.mockResolvedValueOnce({ assets: [{ base64: 'TE9HTw==', type: 'image/png' }] }).mockResolvedValueOnce({ assets: [{ base64: 'U0lHTg==', type: 'image/jpeg' }] });
    const goBack = jest.fn();
    const utils = renderWithStore(<BusinessFormScreen route={formRoute({})} navigation={{ goBack } as never} />, stateWith(false));
    await settle();
    fill(utils, { name: 'New Shop', phone: '9876543210', email: 'shop@example.com' });
    fireEvent.press(utils.getByTestId('business-logo-choose'));
    await waitFor(() => expect(utils.getByTestId('business-logo-preview')).toBeTruthy());
    fireEvent.press(utils.getByTestId('business-signature-choose'));
    await waitFor(() => expect(utils.getByTestId('business-signature-preview')).toBeTruthy());
    fireEvent.press(utils.getByTestId('team-member-2'));
    fireEvent.press(utils.getByTestId('business-save'));

    await waitFor(() => expect(admin.create).toHaveBeenCalledWith(expect.objectContaining({ phone: '9876543210', email: 'shop@example.com' })));
    await waitFor(() => expect(images.upload).toHaveBeenCalledWith(11, 'logo', 'image/png', 'TE9HTw=='));
    expect(images.upload).toHaveBeenCalledWith(11, 'signature', 'image/jpeg', 'U0lHTg==');
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('refuses an image over 500 KB before uploading', async () => {
    const picker = launchImageLibrary as jest.Mock;
    picker.mockResolvedValueOnce({ assets: [{ base64: 'A'.repeat(700_000), type: 'image/png' }] });
    const utils = renderWithStore(<BusinessFormScreen route={formRoute({})} navigation={{ goBack: jest.fn() } as never} />, stateWith(false));
    await settle();
    fireEvent.press(utils.getByTestId('business-logo-choose'));
    expect(await utils.findByTestId('business-logo-error')).toBeTruthy();
    expect(utils.queryByTestId('business-logo-preview')).toBeNull();
  });

  it('requires at least one member before calling the API', async () => {
    const utils = renderWithStore(<BusinessFormScreen route={formRoute({})} navigation={{ goBack: jest.fn() } as never} />, stateWith(false));
    await settle();
    fill(utils, { name: 'New Shop' });
    fireEvent.press(utils.getByTestId('team-employee-3'));
    fireEvent.press(utils.getByTestId('business-save'));
    expect(await utils.findByTestId('team-error')).toBeTruthy();
    expect(admin.create).not.toHaveBeenCalled();
  });

  it('blocks invalid details (name, GSTIN, state code)', async () => {
    const utils = renderWithStore(<BusinessFormScreen route={formRoute({})} navigation={{ goBack: jest.fn() } as never} />, stateWith(false));
    await settle();
    fill(utils, { name: '', gstNumber: 'BAD', stateCode: '9' });
    fireEvent.press(utils.getByTestId('team-member-2'));
    fireEvent.press(utils.getByTestId('business-save'));
    expect(await utils.findByTestId('error-name')).toBeTruthy();
    expect(utils.getByTestId('error-gstNumber')).toBeTruthy();
    expect(utils.getByTestId('error-stateCode')).toBeTruthy();
    expect(admin.create).not.toHaveBeenCalled();
  });

  it('shows a duplicate-name conflict as a banner and stays', async () => {
    admin.create.mockRejectedValue(new ApiError({ message: 'A business with this name already exists.', status: 409 }));
    const goBack = jest.fn();
    const utils = renderWithStore(<BusinessFormScreen route={formRoute({})} navigation={{ goBack } as never} />, stateWith(false));
    await settle();
    fill(utils, { name: 'Shree Traders' });
    fireEvent.press(utils.getByTestId('team-member-2'));
    fireEvent.press(utils.getByTestId('business-save'));
    expect(await utils.findByText('A business with this name already exists.')).toBeTruthy();
    expect(goBack).not.toHaveBeenCalled();
  });

  it('edits: pre-fills, keeps the logo, can deactivate, and does not offer a team picker', async () => {
    admin.update.mockResolvedValue({ ...detail, isActive: false });
    const utils = renderWithStore(<BusinessFormScreen route={formRoute({ businessId: 7 })} navigation={{ goBack: jest.fn() } as never} />, stateWith(true));
    await settle();
    expect(utils.getByTestId('input-name').props.value).toBe('Shree Traders');
    expect(utils.queryByTestId('team-picker')).toBeNull();
    expect(members.list).not.toHaveBeenCalled();
    fireEvent(utils.getByTestId('business-active'), 'valueChange', false);
    fireEvent.press(utils.getByTestId('business-save'));
    await waitFor(() => expect(admin.update).toHaveBeenCalledWith(7, expect.objectContaining({ name: 'Shree Traders', logoUrl: 'https://x.test/l.png', isActive: false, gstNumber: '27AAPFU0939F1ZV' })));
  });

  it('confirms before deleting, then returns to the list', async () => {
    admin.remove.mockResolvedValue();
    const popToTop = jest.fn();
    const utils = renderWithStore(<BusinessFormScreen route={formRoute({ businessId: 7 })} navigation={{ goBack: jest.fn(), popToTop } as never} />, stateWith(true));
    await settle();
    fireEvent.press(utils.getByTestId('business-delete'));
    expect(admin.remove).not.toHaveBeenCalled();
    fireEvent.press(utils.getByTestId('confirm-dialog-confirm'));
    await waitFor(() => expect(admin.remove).toHaveBeenCalledWith(7));
    await waitFor(() => expect(popToTop).toHaveBeenCalled());
  });

  it('is blocked for a non-Admin and loads nothing', async () => {
    const utils = renderWithStore(<BusinessFormScreen route={formRoute({})} navigation={{ goBack: jest.fn() } as never} />, stateFor(memberUser));
    await settle();
    expect(utils.getByText('Only the Admin can manage members.')).toBeTruthy();
    expect(utils.queryByTestId('business-save')).toBeNull();
    expect(members.list).not.toHaveBeenCalled();
  });
});

describe('BusinessTeamScreen', () => {
  const route = { key: 't', name: 'BusinessTeam', params: { businessId: 7 } } as never;
  beforeEach(() => {
    resetMocks(admin, members);
    members.list.mockResolvedValue({ items: people, total: 3, page: 1, pageSize: 100 });
  });

  it('starts from the current team and saves the replacement set', async () => {
    admin.setMembers.mockResolvedValue(detail);
    const goBack = jest.fn();
    const utils = renderWithStore(<BusinessTeamScreen route={route} navigation={{ goBack, navigate: jest.fn() } as never} />, stateWith(true));
    await settle();
    fireEvent.press(utils.getByTestId('team-employee-3')); // unassign Ravi
    fireEvent.press(utils.getByTestId('team-save'));
    await waitFor(() => expect(admin.setMembers).toHaveBeenCalledWith(7, { memberIds: [2], employeeIds: [] }));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('refuses an empty member set without calling the API', async () => {
    const utils = renderWithStore(<BusinessTeamScreen route={route} navigation={{ goBack: jest.fn(), navigate: jest.fn() } as never} />, stateWith(true));
    await settle();
    fireEvent.press(utils.getByTestId('team-member-2'));
    fireEvent.press(utils.getByTestId('team-save'));
    expect(await utils.findByTestId('team-save-error')).toBeTruthy();
    expect(admin.setMembers).not.toHaveBeenCalled();
  });

  it('shows the server rule when the team change is refused', async () => {
    admin.setMembers.mockRejectedValue(new ApiError({ message: 'Every business must have at least one assigned member.', status: 400 }));
    const utils = renderWithStore(<BusinessTeamScreen route={route} navigation={{ goBack: jest.fn(), navigate: jest.fn() } as never} />, stateWith(true));
    await settle();
    fireEvent.press(utils.getByTestId('team-save'));
    expect(await utils.findByText('Every business must have at least one assigned member.')).toBeTruthy();
  });

  it('opens a person\'s permissions with their role', async () => {
    const navigate = jest.fn();
    const utils = renderWithStore(<BusinessTeamScreen route={route} navigation={{ goBack: jest.fn(), navigate } as never} />, stateWith(true));
    await settle();
    fireEvent.press(utils.getByTestId('assigned-3'));
    expect(navigate).toHaveBeenCalledWith('MemberPermissions', { businessId: 7, userId: 3, name: 'Ravi', role: 'Employee' });
  });
});

describe('MemberPermissionsScreen', () => {
  const memberRoute = { key: 'p', name: 'MemberPermissions', params: { businessId: 7, userId: 2, name: 'Asha', role: 'Member' } } as never;
  const employeeRoute = { key: 'p', name: 'MemberPermissions', params: { businessId: 7, userId: 3, name: 'Ravi', role: 'Employee' } } as never;
  beforeEach(() => resetMocks(admin));

  it('loads the flags, lets the Admin toggle them and saves all of them', async () => {
    admin.getPermissions.mockResolvedValue({ ...emptyPermissions(), ViewBusiness: true });
    admin.setPermissions.mockResolvedValue(emptyPermissions());
    const goBack = jest.fn();
    const utils = renderWithStore(<MemberPermissionsScreen route={memberRoute} navigation={{ goBack } as never} />, stateFor(adminUser));
    expect(await utils.findByTestId('permissions-editor')).toBeTruthy();
    expect(utils.getByTestId('perm-ViewBusiness').props.value).toBe(true);
    expect(utils.getByTestId('perm-AddExpenses').props.value).toBe(false);
    fireEvent(utils.getByTestId('perm-AddExpenses'), 'valueChange', true);
    fireEvent(utils.getByTestId('perm-ViewBusiness'), 'valueChange', false);
    fireEvent.press(utils.getByTestId('permissions-save'));

    await waitFor(() => expect(admin.setPermissions).toHaveBeenCalledWith(7, 2, { ...emptyPermissions(), AddExpenses: true }));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('shows an Employee only the view rights', async () => {
    admin.getPermissions.mockResolvedValue(emptyPermissions());
    const utils = renderWithStore(<MemberPermissionsScreen route={employeeRoute} navigation={{ goBack: jest.fn() } as never} />, stateFor(adminUser));
    await utils.findByTestId('permissions-editor');
    expect(utils.getByTestId('perm-ViewSales')).toBeTruthy();
    expect(utils.queryByTestId('perm-AddSales')).toBeNull();
    expect(utils.queryByTestId('perm-RecordPayments')).toBeNull();
  });

  it('shows a retryable error when loading fails and a banner when saving fails', async () => {
    admin.getPermissions.mockRejectedValueOnce(new ApiError({ message: 'This user is not assigned to the business.', status: 404 }));
    const a = renderWithStore(<MemberPermissionsScreen route={memberRoute} navigation={{ goBack: jest.fn() } as never} />, stateFor(adminUser));
    expect(await a.findByText('This user is not assigned to the business.')).toBeTruthy();
    a.unmount();

    admin.getPermissions.mockResolvedValueOnce(emptyPermissions());
    admin.setPermissions.mockRejectedValueOnce(new ApiError({ message: 'Cannot reach the server', isNetworkError: true }));
    const b = renderWithStore(<MemberPermissionsScreen route={memberRoute} navigation={{ goBack: jest.fn() } as never} />, stateFor(adminUser));
    await b.findByTestId('permissions-editor');
    fireEvent.press(b.getByTestId('permissions-save'));
    expect(await b.findByTestId('permissions-error')).toBeTruthy();
  });

  it('never loads anything for a non-Admin', async () => {
    const utils = renderWithStore(<MemberPermissionsScreen route={memberRoute} navigation={{ goBack: jest.fn() } as never} />, stateFor(memberUser));
    await settle();
    expect(utils.getByText('Only the Admin can manage members.')).toBeTruthy();
    expect(admin.getPermissions).not.toHaveBeenCalled();
  });
});
