import { createAsyncThunk } from '@reduxjs/toolkit';
import { productService, ProductListParams } from '../../services/productService';
import type { CatalogProduct, PagedResult, Product, SaveProductRequest } from '../../types/api';
import type { SerializedError } from '../types';
import { serializeError } from './serializeError';

type Config = { rejectValue: SerializedError };

export const fetchProducts = createAsyncThunk<PagedResult<Product>, ProductListParams | undefined, Config>('product/fetchList', async (params, { rejectWithValue }) => {
  try {
    return await productService.list(params ?? {});
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

/** `id` present = update, absent = create. */
export const saveProduct = createAsyncThunk<Product, { id?: number; body: SaveProductRequest }, Config>('product/save', async ({ id, body }, { rejectWithValue }) => {
  try {
    return id === undefined ? await productService.create(body) : await productService.update(id, body);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const deleteProduct = createAsyncThunk<number, number, Config>('product/delete', async (id, { rejectWithValue }) => {
  try {
    await productService.remove(id);
    return id;
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const fetchCatalog = createAsyncThunk<PagedResult<CatalogProduct>, { businessId: number } & ProductListParams, Config>('product/fetchCatalog', async ({ businessId, ...params }, { rejectWithValue }) => {
  try {
    return await productService.catalog(businessId, params);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});
