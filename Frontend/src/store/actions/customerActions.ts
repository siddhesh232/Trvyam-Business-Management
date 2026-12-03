import { createAsyncThunk } from '@reduxjs/toolkit';
import { customerService, CustomerListParams } from '../../services/customerService';
import type { Customer, PagedResult, ResolveCustomerRequest, ResolveCustomerResponse, UpdateCustomerRequest } from '../../types/api';
import type { SerializedError } from '../types';
import { serializeError } from './serializeError';

type Config = { rejectValue: SerializedError };

export const fetchCustomers = createAsyncThunk<PagedResult<Customer>, { businessId: number } & CustomerListParams, Config>('customer/fetchList', async ({ businessId, ...params }, { rejectWithValue }) => {
  try {
    return await customerService.list(businessId, params);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const resolveCustomer = createAsyncThunk<ResolveCustomerResponse & { businessId: number }, { businessId: number; body: ResolveCustomerRequest }, Config>('customer/resolve', async ({ businessId, body }, { rejectWithValue }) => {
  try {
    return { ...(await customerService.resolve(businessId, body)), businessId };
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const updateCustomer = createAsyncThunk<{ businessId: number; customer: Customer }, { businessId: number; id: number; body: UpdateCustomerRequest }, Config>('customer/update', async ({ businessId, id, body }, { rejectWithValue }) => {
  try {
    return { businessId, customer: await customerService.update(businessId, id, body) };
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

/** Admin only: the whole customer database. */
export const fetchAllCustomers = createAsyncThunk<PagedResult<Customer>, CustomerListParams | undefined, Config>('customer/fetchAll', async (params, { rejectWithValue }) => {
  try {
    return await customerService.listAll(params ?? {});
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const updateAnyCustomer = createAsyncThunk<Customer, { id: number; body: UpdateCustomerRequest }, Config>('customer/updateAny', async ({ id, body }, { rejectWithValue }) => {
  try {
    return await customerService.updateAny(id, body);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});
