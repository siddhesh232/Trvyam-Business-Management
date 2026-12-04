import { createAsyncThunk } from '@reduxjs/toolkit';
import { invoiceService, InvoiceListParams } from '../../services/invoiceService';
import type { CancelInvoiceRequest, Invoice, InvoiceListItem, PagedResult } from '../../types/api';
import type { SerializedError } from '../types';
import { serializeError } from './serializeError';

type Config = { rejectValue: SerializedError };

export const fetchInvoices = createAsyncThunk<PagedResult<InvoiceListItem>, { businessId: number } & InvoiceListParams, Config>('invoice/fetchList', async ({ businessId, ...params }, { rejectWithValue }) => {
  try {
    return await invoiceService.list(businessId, params);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const fetchInvoice = createAsyncThunk<Invoice, { businessId: number; id: number }, Config>('invoice/fetchOne', async ({ businessId, id }, { rejectWithValue }) => {
  try {
    return await invoiceService.get(businessId, id);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const issueInvoice = createAsyncThunk<Invoice, { businessId: number; saleId: number }, Config>('invoice/issue', async ({ businessId, saleId }, { rejectWithValue }) => {
  try {
    return await invoiceService.issue(businessId, saleId);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const cancelInvoice = createAsyncThunk<Invoice, { businessId: number; id: number; body: CancelInvoiceRequest }, Config>('invoice/cancel', async ({ businessId, id, body }, { rejectWithValue }) => {
  try {
    return await invoiceService.cancel(businessId, id, body);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});
