import type { CreateMemberRequest, Member, UpdateMemberRequest } from '../types/api';
import type { MemberFormValues } from './validation';

export const emptyMemberForm = (): MemberFormValues => ({ name: '', username: '', mobile: '', email: '', password: '' });

export const memberToForm = (m: Member): MemberFormValues => ({ name: m.name, username: m.username, mobile: m.mobile, email: m.email ?? '', password: '' });

export function toCreateMemberRequest(values: MemberFormValues, options: { role: 'Member' | 'Employee'; businessIds: number[] }): CreateMemberRequest {
  return {
    role: options.role,
    name: values.name.trim(),
    username: values.username.trim(),
    mobile: values.mobile.trim(),
    email: values.email.trim() || null,
    password: values.password,
    businessIds: options.businessIds,
  };
}

/** The server replaces every field, so values the form does not edit are sent back unchanged (date of birth, avatar). */
export function toUpdateMemberRequest(existing: Member, values: MemberFormValues, options: { isActive: boolean; businessIds: number[] }): UpdateMemberRequest {
  return {
    name: values.name.trim(),
    mobile: values.mobile.trim(),
    email: values.email.trim() || null,
    dateOfBirth: existing.dateOfBirth ?? null,
    avatarUrl: existing.avatarUrl ?? null,
    isActive: options.isActive,
    businessIds: options.businessIds,
  };
}

export const toggleId = (ids: number[], id: number): number[] => (ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]);
