import { apiEndpoints } from '../constants/apiEndpoints';
import type { AuditAction, AuditLogEntry, PagedResult } from '../types/api';
import { apiClient } from '../utils/apiClient';
import { compactParams } from '../utils/helpers';

export interface AuditListParams {
  entityName?: string;
  businessId?: number;
  action?: AuditAction;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

/** Admin only on the server. Read only. */
export const auditService = {
  async list(params: AuditListParams = {}): Promise<PagedResult<AuditLogEntry>> {
    return (await apiClient.get<PagedResult<AuditLogEntry>>(apiEndpoints.auditLogs, { params: compactParams({ ...params }) })).data;
  },
};
