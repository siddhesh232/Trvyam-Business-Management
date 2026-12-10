import type { CatalogProduct, MemberSaveProductRequest, Product, SaveProductRequest } from '../types/api';
import type { ProductFormValues } from './validation';

export function emptyProductForm(): ProductFormValues {
  return { name: '', sku: '', category: '', description: '', sellingPrice: '', purchasePrice: '0', gstRate: '18', hsnCode: '', unit: 'pcs', stockQuantity: '' };
}

const stockText = (stock: number | null | undefined) => (stock === null || stock === undefined ? '' : String(stock));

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
    stockQuantity: stockText(product.stockQuantity),
  };
}

/** A member never receives the cost price, so editing starts with 0 there (it is not sent back on edit). */
export function catalogProductToForm(product: CatalogProduct): ProductFormValues {
  return {
    name: product.name,
    sku: product.sku,
    category: product.category ?? '',
    description: product.description ?? '',
    sellingPrice: String(product.sellingPrice),
    purchasePrice: '0',
    gstRate: String(product.gstRate),
    hsnCode: product.hsnCode ?? '',
    unit: product.unit,
    stockQuantity: stockText(product.stockQuantity),
  };
}

const orNull = (value: string) => (value.trim() === '' ? null : value.trim());
const stockOrNull = (value: string) => (value.trim() === '' ? null : Number(value));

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
    stockQuantity: stockOrNull(values.stockQuantity),
  };
}

/** Member request. The cost price is sent only when adding; on edit the server keeps the Admin's value. */
export function toMemberSaveProductRequest(values: ProductFormValues, isEdit: boolean): MemberSaveProductRequest {
  return {
    name: values.name.trim(),
    description: orNull(values.description),
    sku: values.sku.trim(),
    category: orNull(values.category),
    sellingPrice: Number(values.sellingPrice),
    gstRate: Number(values.gstRate),
    hsnCode: orNull(values.hsnCode),
    unit: values.unit.trim(),
    stockQuantity: stockOrNull(values.stockQuantity),
    ...(isEdit ? {} : { purchasePrice: Number(values.purchasePrice) }),
  };
}

/** "90 kg in stock" / "Out of stock" / null when stock is not tracked. */
export function stockLabel(stock: number | null | undefined, unit: string, inStock: string, outOfStock: string): string | null {
  if (stock === null || stock === undefined) {
    return null;
  }
  return stock <= 0 ? outOfStock : `${inStock}: ${Number(stock.toFixed(3))} ${unit}`;
}
