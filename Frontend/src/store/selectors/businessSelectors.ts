import type { PermissionKey } from '../../types/api';
import type { RootState } from '../reducers';

export const selectBusinesses = (s: RootState) => s.business.items;
export const selectBusinessStatus = (s: RootState) => s.business.status;
export const selectBusinessError = (s: RootState) => s.business.error;
export const selectPermissionsFor = (businessId: number) => (s: RootState) => s.business.permissionsByBusiness[businessId];

/** UI-level check only. The API enforces the same rule on every request. */
export const selectCan = (businessId: number, permission: PermissionKey) => (s: RootState) =>
  s.auth.user?.role === 'Admin' || s.business.permissionsByBusiness[businessId]?.permissions[permission] === true;
export const selectBusinessDetail = (businessId: number) => (s: RootState) => s.business.details[businessId];

/** True when the caller holds at least one of the permissions (Admin always does). UI-level only. */
export const selectCanAny = (businessId: number, permissions: readonly PermissionKey[]) => (s: RootState) =>
  s.auth.user?.role === 'Admin' || permissions.some(p => s.business.permissionsByBusiness[businessId]?.permissions[p] === true);
