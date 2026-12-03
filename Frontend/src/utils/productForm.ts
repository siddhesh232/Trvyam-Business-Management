import type { Product, SaveProductRequest } from '../types/api';
import type { ProductFormValues } from './validation';

export function emptyProductForm(): ProductFormValues {
  return { name: '', sku: '', category: '', description: '', sellingPrice: '', purchasePrice: '0', gstRate: '18', hsnCode: '', unit: 'pcs' };
}

export function productToForm(product: Product): ProductFormValues {
  return {
    name: product.name,
    sku: product.sku,
    category: product.category ?? '',
    description: product.description ?? '',
    sellingPrice: String(product.sellingPrice),
    purchasePrice: String(product.purchasePrice),
    gstRate: String(product.gstRate),
    hsnCode: product.hsnCode ?? '',
    unit: product.unit,
  };
}

const orNull = (value: string) => (value.trim() === '' ? null : value.trim());

/** Typed strings -> request. Only converts what was typed; the server owns validation and all pricing rules. */
export function toSaveProductRequest(values: ProductFormValues, options: { isActive: boolean; businessIds: number[] }): SaveProductRequest {
  return {
    name: values.name.trim(),
    description: orNull(values.description),
    sku: values.sku.trim(),
    category: orNull(values.category),
    sellingPrice: Number(values.sellingPrice),
    purchasePrice: Number(values.purchasePrice),
    gstRate: Number(values.gstRate),
    hsnCode: orNull(values.hsnCode),
    unit: values.unit.trim(),
    isActive: options.isActive,
    businessIds: options.businessIds,
  };
}
