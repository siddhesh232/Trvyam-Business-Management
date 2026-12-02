import { createAsyncThunk } from '@reduxjs/toolkit';
import { memberService, MemberListParams } from '../../services/memberService';
import type { CreateMemberRequest, Member, PagedResult, UpdateMemberRequest } from '../../types/api';
import type { SerializedError } from '../types';
import { serializeError } from './serializeError';

type Config = { rejectValue: SerializedError };

export const fetchMembers = createAsyncThunk<PagedResult<Member>, MemberListParams | undefined, Config>('member/fetchList', async (params, { rejectWithValue }) => {
  try {
    return await memberService.list(params ?? {});
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const createMember = createAsyncThunk<Member, CreateMemberRequest, Config>('member/create', async (body, { rejectWithValue }) => {
  try {
    return await memberService.create(body);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const updateMember = createAsyncThunk<Member, { id: number; body: UpdateMemberRequest }, Config>('member/update', async ({ id, body }, { rejectWithValue }) => {
  try {
    return await memberService.update(id, body);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const deleteMember = createAsyncThunk<number, number, Config>('member/delete', async (id, { rejectWithValue }) => {
  try {
    await memberService.remove(id);
    return id;
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

/** The Admin sets a member's password (the only reset path for members). Nothing is stored in Redux. */
export const setMemberPassword = createAsyncThunk<void, { id: number; newPassword: string }, Config>('member/setPassword', async ({ id, newPassword }, { rejectWithValue }) => {
  try {
    await memberService.setPassword(id, newPassword);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});
