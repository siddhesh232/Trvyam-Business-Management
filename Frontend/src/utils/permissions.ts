import { PermissionGroup, PERMISSION_GROUPS } from '../constants/permissions';
import { MemberPermissions, PERMISSION_KEYS, PermissionKey, UserRole } from '../types/api';

/** `ViewBusiness` <-> `canViewBusiness` (the admin permissions endpoint uses `Can…` flag names). */
const wireKey = (key: PermissionKey) => `can${key}`;

export function permissionsFromWire(dto: Record<string, unknown>): MemberPermissions {
  return Object.fromEntries(PERMISSION_KEYS.map(key => [key, dto[wireKey(key)] === true])) as MemberPermissions;
}

/** All 21 flags are always sent: the server copies every flag, so a missing one would silently become false. */
export function permissionsToWire(permissions: MemberPermissions): Record<string, boolean> {
  return Object.fromEntries(PERMISSION_KEYS.map(key => [wireKey(key), permissions[key] === true]));
}

export const emptyPermissions = (): MemberPermissions => Object.fromEntries(PERMISSION_KEYS.map(key => [key, false])) as MemberPermissions;

/** Employees only ever receive View* rights (the server ignores the rest), so only those are offered. */
export function groupsForRole(role: UserRole): PermissionGroup[] {
  if (role !== 'Employee') {
    return PERMISSION_GROUPS;
  }
  return PERMISSION_GROUPS.map(g => ({ ...g, options: g.options.filter(o => o.key.startsWith('View')) })).filter(g => g.options.length > 0);
}
