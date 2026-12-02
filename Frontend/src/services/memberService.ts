import { apiEndpoints } from '../constants/apiEndpoints';
import type { CreateMemberRequest, Member, PagedResult, UpdateMemberRequest } from '../types/api';
import { apiClient } from '../utils/apiClient';
import { compactParams } from '../utils/helpers';

export interface MemberListParams {
  q?: string;
  page?: number;
  pageSize?: number;
}

export const memberService = {
  async list(params: MemberListParams = {}): Promise<PagedResult<Member>> {
    return (await apiClient.get<PagedResult<Member>>(apiEndpoints.users, { params: compactParams({ ...params }) })).data;
  },
  async create(body: CreateMemberRequest): Promise<Member> {
    return (await apiClient.post<Member>(apiEndpoints.users, body)).data;
  },
  async update(id: number, body: UpdateMemberRequest): Promise<Member> {
    return (await apiClient.put<Member>(apiEndpoints.user(id), body)).data;
  },
  async remove(id: number): Promise<void> {
    await apiClient.delete(apiEndpoints.user(id));
  },
  async setPassword(id: number, newPassword: string): Promise<void> {
    await apiClient.post(apiEndpoints.userSetPassword(id), { newPassword });
  },
};
