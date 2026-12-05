import React from 'react';
import { fireEvent, waitFor } from '@testing-library/react-native';
import { EditProfileScreen } from '../../src/screens/Profile/EditProfileScreen';
import { ProfileScreen } from '../../src/screens/Profile/ProfileScreen';
import { authService } from '../../src/services/authService';
import { ApiError } from '../../src/utils/apiClient';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/authService');
const service = authService as jest.Mocked<typeof authService>;
const props = (nav: object = {}) => ({ navigation: nav as never, route: { key: 'e', name: 'EditProfile' } as never });
const type = (u: ReturnType<typeof renderWithStore>, name: string, text: string) => fireEvent.changeText(u.getByTestId(`input-${name}`), text);

beforeEach(() => resetMocks(service));

describe('EditProfileScreen', () => {
  it('starts with the current profile', () => {
    const utils = renderWithStore(<EditProfileScreen {...props()} />, stateFor(adminUser));
    expect(utils.getByTestId('input-name').props.value).toBe('Site Admin');
    expect(utils.getByTestId('input-mobile').props.value).toBe('9000000000');
    expect(utils.getByTestId('input-email').props.value).toBe('admin@example.test');
    expect(utils.getByTestId('input-avatarUrl').props.value).toBe('');
  });

  it('is Admin only and sends nothing for a member', () => {
    const utils = renderWithStore(<EditProfileScreen {...props()} />, stateFor(memberUser));
    expect(utils.getByText('Only the Admin can edit this profile.')).toBeTruthy();
    expect(service.updateProfile).not.toHaveBeenCalled();
  });

  it('shows validation messages and does not send an invalid form', async () => {
    const utils = renderWithStore(<EditProfileScreen {...props()} />, stateFor(adminUser));
    type(utils, 'name', '');
    type(utils, 'email', 'nope');
    type(utils, 'avatarUrl', 'http://x.test/a.png');
    fireEvent.press(utils.getByTestId('profile-save'));
    expect(await utils.findByText('This field is required')).toBeTruthy();
    expect(utils.getByText('Enter a valid email address')).toBeTruthy();
    expect(utils.getByText('Enter a link starting with https://')).toBeTruthy();
    expect(service.updateProfile).not.toHaveBeenCalled();
  });

  it('saves trimmed values, shows the server result as the signed-in user, then goes back', async () => {
    service.updateProfile.mockResolvedValue({ ...adminUser, name: 'Renamed Admin', mobile: '9111111111' });
    const goBack = jest.fn();
    const utils = renderWithStore(<EditProfileScreen {...props({ goBack })} />, stateFor(adminUser));
    type(utils, 'name', '  Renamed Admin ');
    type(utils, 'mobile', '91111 11111');
    fireEvent.press(utils.getByTestId('profile-save'));
    await waitFor(() => expect(service.updateProfile).toHaveBeenCalledWith({ name: 'Renamed Admin', mobile: '91111 11111', email: 'admin@example.test', avatarUrl: null }));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
    expect(utils.store.getState().auth.user?.mobile).toBe('9111111111');
  });

  it('sends the photo link back when there is one', async () => {
    service.updateProfile.mockResolvedValue(adminUser);
    const utils = renderWithStore(<EditProfileScreen {...props({ goBack: jest.fn() })} />, stateFor({ ...adminUser, avatarUrl: 'https://x.test/a.png' }));
    expect(utils.getByTestId('input-avatarUrl').props.value).toBe('https://x.test/a.png');
    fireEvent.press(utils.getByTestId('profile-save'));
    await waitFor(() => expect(service.updateProfile).toHaveBeenCalledWith(expect.objectContaining({ avatarUrl: 'https://x.test/a.png' })));
  });

  it('puts a server field error under the field and stays', async () => {
    service.updateProfile.mockRejectedValue(new ApiError({ message: 'Validation failed', status: 400, fieldErrors: { mobile: ['That mobile number is already in use.'] } }));
    const goBack = jest.fn();
    const utils = renderWithStore(<EditProfileScreen {...props({ goBack })} />, stateFor(adminUser));
    fireEvent.press(utils.getByTestId('profile-save'));
    expect(await utils.findByText('That mobile number is already in use.')).toBeTruthy();
    expect(goBack).not.toHaveBeenCalled();
  });

  it('shows any other refusal on the form and stays', async () => {
    service.updateProfile.mockRejectedValue(new ApiError({ message: 'Server down', status: 500 }));
    const goBack = jest.fn();
    const utils = renderWithStore(<EditProfileScreen {...props({ goBack })} />, stateFor(adminUser));
    fireEvent.press(utils.getByTestId('profile-save'));
    expect(await utils.findByTestId('profile-form-error')).toBeTruthy();
    expect(utils.getByText('Server down')).toBeTruthy();
    expect(goBack).not.toHaveBeenCalled();
  });
});

describe('ProfileScreen edit entry', () => {
  it('shows Edit profile to the Admin only', () => {
    const navigate = jest.fn();
    const admin = renderWithStore(<ProfileScreen navigation={{ navigate } as never} route={{ key: 'p', name: 'ProfileHome' } as never} />, stateFor(adminUser));
    fireEvent.press(admin.getByTestId('edit-profile-button'));
    expect(navigate).toHaveBeenCalledWith('EditProfile');
    admin.unmount();
    const member = renderWithStore(<ProfileScreen navigation={{ navigate } as never} route={{ key: 'p', name: 'ProfileHome' } as never} />, stateFor(memberUser));
    expect(member.queryByTestId('edit-profile-button')).toBeNull();
  });
});
