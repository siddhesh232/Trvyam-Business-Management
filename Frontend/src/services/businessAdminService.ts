import { apiEndpoints } from '../constants/apiEndpoints';
import type { BusinessDetail, CreateBusinessRequest, MemberPermissions, SetBusinessMembersRequest, UpdateBusinessRequest } from '../types/api';
import { apiClient } from '../utils/apiClient';
import { permissionsFromWire, permissionsToWire } from '../utils/permissions';

/** Admin-only business management (create, edit, delete, team, per-member permissions). */
export const businessAdminService = {
  async create(body: CreateBusinessRequest): Promise<BusinessDetail> {
    return (await apiClient.post<BusinessDetail>(apiEndpoints.businesses, body)).data;
  },
  async update(id: number, body: UpdateBusinessRequest): Promise<BusinessDetail> {
    return (await apiClient.put<BusinessDetail>(apiEndpoints.business(id), body)).data;
  },
  async remove(id: number): Promise<void> {
    await apiClient.delete(apiEndpoints.business(id));
  },
  async setMembers(id: number, body: SetBusinessMembersRequest): Promise<BusinessDetail> {
    return (await apiClient.put<BusinessDetail>(apiEndpoints.businessMembers(id), body)).data;
  },
  async getPermissions(businessId: number, userId: number): Promise<MemberPermissions> {
    return permissionsFromWire((await apiClient.get<Record<string, unknown>>(apiEndpoints.memberPermissions(businessId, userId))).data);
  },
  async setPermissions(businessId: number, userId: number, permissions: MemberPermissions): Promise<MemberPermissions> {
    return permissionsFromWire((await apiClient.put<Record<string, unknown>>(apiEndpoints.memberPermissions(businessId, userId), permissionsToWire(permissions))).data);
  },
};
