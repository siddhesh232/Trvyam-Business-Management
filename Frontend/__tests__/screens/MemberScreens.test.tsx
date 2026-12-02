import React from 'react';
import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { MemberFormScreen } from '../../src/screens/Members/MemberFormScreen';
import { MemberListScreen } from '../../src/screens/Members/MemberListScreen';
import { MemberPasswordScreen } from '../../src/screens/Members/MemberPasswordScreen';
import { businessService } from '../../src/services/businessService';
import { memberService } from '../../src/services/memberService';
import { initialMemberState } from '../../src/store/reducers/memberReducer';
import { initialBusinessState } from '../../src/store/reducers/businessReducer';
import type { Member } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const { useEffect } = jest.requireActual('react');
  return { ...actual, useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('../../src/services/memberService');
jest.mock('../../src/services/businessService');
const members = memberService as jest.Mocked<typeof memberService>;
const businesses = businessService as jest.Mocked<typeof businessService>;

const asha: Member = { id: 2, name: 'Asha Member', username: 'asha', role: 'Member', mobile: '9876543210', email: 'a@x.test', dateOfBirth: '1995-04-01', avatarUrl: null, isActive: true, businessIds: [7] };
const stateWith = (items: Member[]) => ({
  ...stateFor(adminUser),
  member: { ...initialMemberState, items, total: items.length, page: 1, status: 'succeeded' as const },
  business: { ...initialBusinessState, items: [{ id: 7, name: 'Shree Traders', isActive: true, memberCount: 1 }, { id: 8, name: 'Corner Shop', isActive: true, memberCount: 0 }], total: 2 },
});
const settle = () => act(async () => {});
const fill = (utils: ReturnType<typeof renderWithStore>, values: Record<string, string>) => Object.entries(values).forEach(([n, t]) => fireEvent.changeText(utils.getByTestId(`input-${n}`), t));

describe('MemberListScreen', () => {
  beforeEach(() => resetMocks(members, businesses));

  it('lists members with role and inactive badges and opens the editor', async () => {
    members.list.mockResolvedValue({ items: [asha, { ...asha, id: 3, name: 'Ravi Staff', username: 'ravi', role: 'Employee', isActive: false }], total: 2, page: 1, pageSize: 20 });
    const navigate = jest.fn();
    const utils = renderWithStore(<MemberListScreen route={{ key: 'l', name: 'MemberList' } as never} navigation={{ navigate } as never} />, stateFor(adminUser));
    expect(await utils.findByTestId('member-2')).toBeTruthy();
    expect(utils.getByText('Inactive')).toBeTruthy();
    expect(utils.getAllByText('98765 43210', { exact: false }).length).toBe(2);
    fireEvent.press(utils.getByTestId('member-2'));
    expect(navigate).toHaveBeenCalledWith('MemberForm', { userId: 2 });
    fireEvent.press(utils.getByTestId('add-member'));
    expect(navigate).toHaveBeenCalledWith('MemberForm', {});
  });

  it('shows an empty state and a friendly error', async () => {
    members.list.mockResolvedValueOnce({ items: [], total: 0, page: 1, pageSize: 20 });
    const a = renderWithStore(<MemberListScreen route={{ key: 'l', name: 'MemberList' } as never} navigation={{ navigate: jest.fn() } as never} />, stateFor(adminUser));
    expect(await a.findByText('No members yet')).toBeTruthy();
    a.unmount();
    members.list.mockRejectedValueOnce(new ApiError({ message: 'Server is down', status: 500 }));
    const b = renderWithStore(<MemberListScreen route={{ key: 'l', name: 'MemberList' } as never} navigation={{ navigate: jest.fn() } as never} />, stateFor(adminUser));
    expect(await b.findByText('Server is down')).toBeTruthy();
  });

  it('never calls the API for a non-Admin (screen is blocked even if reached directly)', async () => {
    const utils = renderWithStore(<MemberListScreen route={{ key: 'l', name: 'MemberList' } as never} navigation={{ navigate: jest.fn() } as never} />, stateFor(memberUser));
    expect(await utils.findByText('Only the Admin can manage members.')).toBeTruthy();
    expect(utils.queryByTestId('add-member')).toBeNull();
    expect(members.list).not.toHaveBeenCalled();
  });
});

describe('MemberFormScreen', () => {
  beforeEach(() => {
    resetMocks(members, businesses);
    businesses.list.mockResolvedValue({ items: [{ id: 7, name: 'Shree Traders', isActive: true, memberCount: 1 }, { id: 8, name: 'Corner Shop', isActive: true, memberCount: 0 }], total: 2, page: 1, pageSize: 100 });
  });

  it('creates a member with role, business assignment and the typed password', async () => {
    members.create.mockResolvedValue(asha);
    const goBack = jest.fn();
    const utils = renderWithStore(<MemberFormScreen route={{ key: 'f', name: 'MemberForm', params: {} } as never} navigation={{ goBack } as never} />, stateWith([]));
    await settle();
    fill(utils, { name: 'Asha Member', username: 'asha', mobile: '9876543210', password: 'Secret12345' });
    fireEvent.press(utils.getByTestId('role-Employee'));
    fireEvent.press(utils.getByTestId('business-7'));
    fireEvent.press(utils.getByTestId('member-save'));

    await waitFor(() => expect(members.create).toHaveBeenCalledWith({ role: 'Employee', name: 'Asha Member', username: 'asha', mobile: '9876543210', email: null, password: 'Secret12345', businessIds: [7] }));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('blocks invalid input without calling the API', async () => {
    const utils = renderWithStore(<MemberFormScreen route={{ key: 'f', name: 'MemberForm', params: {} } as never} navigation={{ goBack: jest.fn() } as never} />, stateWith([]));
    await settle();
    fill(utils, { name: 'A', username: 'x', mobile: '123', password: 'weak' });
    fireEvent.press(utils.getByTestId('member-save'));
    expect(await utils.findByTestId('error-username')).toBeTruthy();
    expect(utils.getByTestId('error-mobile')).toBeTruthy();
    expect(utils.getByTestId('error-password')).toBeTruthy();
    expect(members.create).not.toHaveBeenCalled();
  });

  it('shows a server field error (duplicate username) and stays on the form', async () => {
    members.create.mockRejectedValue(new ApiError({ message: 'Conflict', status: 409, fieldErrors: { Username: ['Username is already taken'] } }));
    const goBack = jest.fn();
    const utils = renderWithStore(<MemberFormScreen route={{ key: 'f', name: 'MemberForm', params: {} } as never} navigation={{ goBack } as never} />, stateWith([]));
    await settle();
    fill(utils, { name: 'Asha', username: 'asha', mobile: '9876543210', password: 'Secret12345' });
    fireEvent.press(utils.getByTestId('member-save'));
    expect(await utils.findByText('Username is already taken')).toBeTruthy();
    expect(goBack).not.toHaveBeenCalled();
  });

  it('edits an existing member: no username/password fields, keeps date of birth, can deactivate and re-assign', async () => {
    members.update.mockResolvedValue({ ...asha, isActive: false, businessIds: [8] });
    const utils = renderWithStore(<MemberFormScreen route={{ key: 'f', name: 'MemberForm', params: { userId: 2 } } as never} navigation={{ goBack: jest.fn(), navigate: jest.fn() } as never} />, stateWith([asha]));
    await settle();
    expect(utils.queryByTestId('input-username')).toBeNull();
    expect(utils.queryByTestId('input-password')).toBeNull();
    expect(utils.getByTestId('input-name').props.value).toBe('Asha Member');
    fireEvent(utils.getByTestId('member-active'), 'valueChange', false);
    fireEvent.press(utils.getByTestId('business-7'));
    fireEvent.press(utils.getByTestId('business-8'));
    fireEvent.press(utils.getByTestId('member-save'));
    await waitFor(() => expect(members.update).toHaveBeenCalledWith(2, { name: 'Asha Member', mobile: '9876543210', email: 'a@x.test', dateOfBirth: '1995-04-01', avatarUrl: null, isActive: false, businessIds: [8] }));
  });

  it('shows the server rule when removing the last member of a business is refused', async () => {
    members.update.mockRejectedValue(new ApiError({ message: 'A business must keep at least one active member.', status: 422, code: 'business_needs_member' }));
    const utils = renderWithStore(<MemberFormScreen route={{ key: 'f', name: 'MemberForm', params: { userId: 2 } } as never} navigation={{ goBack: jest.fn(), navigate: jest.fn() } as never} />, stateWith([asha]));
    await settle();
    fireEvent.press(utils.getByTestId('member-save'));
    expect(await utils.findByTestId('member-form-error')).toBeTruthy();
  });

  it('confirms before deleting and opens the set-password screen', async () => {
    members.remove.mockResolvedValue();
    const goBack = jest.fn();
    const navigate = jest.fn();
    const utils = renderWithStore(<MemberFormScreen route={{ key: 'f', name: 'MemberForm', params: { userId: 2 } } as never} navigation={{ goBack, navigate } as never} />, stateWith([asha]));
    await settle();
    fireEvent.press(utils.getByTestId('member-set-password'));
    expect(navigate).toHaveBeenCalledWith('MemberPassword', { userId: 2, name: 'Asha Member' });
    fireEvent.press(utils.getByTestId('member-delete'));
    expect(members.remove).not.toHaveBeenCalled();
    fireEvent.press(utils.getByTestId('confirm-dialog-confirm'));
    await waitFor(() => expect(members.remove).toHaveBeenCalledWith(2));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('is unavailable to a non-Admin and loads nothing', () => {
    const utils = renderWithStore(<MemberFormScreen route={{ key: 'f', name: 'MemberForm', params: {} } as never} navigation={{ goBack: jest.fn() } as never} />, stateFor(memberUser));
    expect(utils.getByText('Only the Admin can manage members.')).toBeTruthy();
    expect(utils.queryByTestId('member-save')).toBeNull();
    expect(businesses.list).not.toHaveBeenCalled();
  });
});

describe('MemberPasswordScreen', () => {
  beforeEach(() => resetMocks(members));
  const route = { key: 'p', name: 'MemberPassword', params: { userId: 2, name: 'Asha Member' } } as never;

  it('sets the password and confirms', async () => {
    members.setPassword.mockResolvedValue();
    const utils = renderWithStore(<MemberPasswordScreen route={route} navigation={{ goBack: jest.fn() } as never} />, stateFor(adminUser));
    fill(utils, { newPassword: 'Another12345', confirmPassword: 'Another12345' });
    fireEvent.press(utils.getByTestId('password-save'));
    await waitFor(() => expect(members.setPassword).toHaveBeenCalledWith(2, 'Another12345'));
    expect(await utils.findByTestId('password-done')).toBeTruthy();
  });

  it('rejects a mismatch or weak password before calling the API', async () => {
    const utils = renderWithStore(<MemberPasswordScreen route={route} navigation={{ goBack: jest.fn() } as never} />, stateFor(adminUser));
    fill(utils, { newPassword: 'Another12345', confirmPassword: 'nope' });
    fireEvent.press(utils.getByTestId('password-save'));
    expect(await utils.findByTestId('error-confirmPassword')).toBeTruthy();
    expect(members.setPassword).not.toHaveBeenCalled();
  });

  it('shows a general server error', async () => {
    members.setPassword.mockRejectedValue(new ApiError({ message: 'Cannot reach the server', isNetworkError: true }));
    const utils = renderWithStore(<MemberPasswordScreen route={route} navigation={{ goBack: jest.fn() } as never} />, stateFor(adminUser));
    fill(utils, { newPassword: 'Another12345', confirmPassword: 'Another12345' });
    fireEvent.press(utils.getByTestId('password-save'));
    expect(await utils.findByTestId('password-error')).toBeTruthy();
  });
});
