import type { UpdateProfileRequest, UserDto } from '../types/api';
import type { ProfileFormValues } from './validation';

export const profileToForm = (user: UserDto): ProfileFormValues => ({ name: user.name, mobile: user.mobile, email: user.email ?? '', avatarUrl: user.avatarUrl ?? '' });

/** The server replaces every field; a blank photo link is sent as null (no photo). */
export function toUpdateProfileRequest(values: ProfileFormValues): UpdateProfileRequest {
  return { name: values.name.trim(), mobile: values.mobile.trim(), email: values.email.trim(), avatarUrl: values.avatarUrl.trim() || null };
}
