import { createAsyncThunk } from '@reduxjs/toolkit';
import { businessAdminService } from '../../services/businessAdminService';
import type { BusinessDetail, CreateBusinessRequest, MemberPermissions, SetBusinessMembersRequest, UpdateBusinessRequest } from '../../types/api';
import type { SerializedError } from '../types';
import { serializeError } from './serializeError';

type Config = { rejectValue: SerializedError };

export const createBusiness = createAsyncThunk<BusinessDetail, CreateBusinessRequest, Config>('businessAdmin/create', async (body, { rejectWithValue }) => {
  try {
    return await businessAdminService.create(body);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const updateBusiness = createAsyncThunk<BusinessDetail, { id: number; body: UpdateBusinessRequest }, Config>('businessAdmin/update', async ({ id, body }, { rejectWithValue }) => {
  try {
    return await businessAdminService.update(id, body);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const deleteBusiness = createAsyncThunk<number, number, Config>('businessAdmin/delete', async (id, { rejectWithValue }) => {
  try {
    await businessAdminService.remove(id);
    return id;
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const setBusinessMembers = createAsyncThunk<BusinessDetail, { id: number; body: SetBusinessMembersRequest }, Config>('businessAdmin/setMembers', async ({ id, body }, { rejectWithValue }) => {
  try {
    return await businessAdminService.setMembers(id, body);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

/** Per-member permissions are edited on one screen and kept in its local state, not in Redux. */
export const fetchMemberPermissions = createAsyncThunk<MemberPermissions, { businessId: number; userId: number }, Config>('businessAdmin/getPermissions', async ({ businessId, userId }, { rejectWithValue }) => {
  try {
    return await businessAdminService.getPermissions(businessId, userId);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const saveMemberPermissions = createAsyncThunk<MemberPermissions, { businessId: number; userId: number; permissions: MemberPermissions }, Config>(
  'businessAdmin/setPermissions',
  async ({ businessId, userId, permissions }, { rejectWithValue }) => {
    try {
      return await businessAdminService.setPermissions(businessId, userId, permissions);
    } catch (error) {
      return rejectWithValue(serializeError(error));
    }
  },
);
