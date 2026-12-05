import { createAsyncThunk } from '@reduxjs/toolkit';
import { auditService, AuditListParams } from '../../services/auditService';
import type { AuditLogEntry, PagedResult } from '../../types/api';
import type { SerializedError } from '../types';
import { serializeError } from './serializeError';

export const fetchAuditLogs = createAsyncThunk<PagedResult<AuditLogEntry>, AuditListParams, { rejectValue: SerializedError }>('audit/fetchList', async (params, { rejectWithValue }) => {
  try {
    return await auditService.list(params);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});
