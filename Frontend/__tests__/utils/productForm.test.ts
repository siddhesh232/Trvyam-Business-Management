import type { Product } from '../../src/types/api';
import { emptyProductForm, productToForm, toSaveProductRequest } from '../../src/utils/productForm';
import { productSchema } from '../../src/utils/validation';

const valid = { ...emptyProductForm(), name: 'Steel Bottle', sku: 'SB-1', sellingPrice: '499.50', purchasePrice: '300', gstRate: '18', hsnCode: '7323', unit: 'pcs' };
const messageFor = (values: object, field: string) => productSchema.safeParse(values).error?.issues.find(i => i.path[0] === field)?.message;

describe('productSchema', () => {
  it('accepts a complete product, and an empty optional HSN', () => {
    expect(productSchema.safeParse(valid).success).toBe(true);
    expect(productSchema.safeParse({ ...valid, hsnCode: '' }).success).toBe(true);
  });

  it('requires name, SKU and unit', () => {
    expect(messageFor({ ...valid, name: ' ' }, 'name')).toBe('This field is required');
    expect(messageFor({ ...valid, sku: '' }, 'sku')).toBe('This field is required');
    expect(messageFor({ ...valid, unit: '' }, 'unit')).toBe('This field is required');
  });

  it('limits money to 2 decimals and rejects negatives or text', () => {
    expect(messageFor({ ...valid, sellingPrice: '10.999' }, 'sellingPrice')).toBeTruthy();
    expect(messageFor({ ...valid, sellingPrice: '-5' }, 'sellingPrice')).toBeTruthy();
    expect(messageFor({ ...valid, purchasePrice: 'abc' }, 'purchasePrice')).toBeTruthy();
  });

  it('keeps the GST rate within 0-100 and HSN within 4-8 digits', () => {
    expect(productSchema.safeParse({ ...valid, gstRate: '0' }).success).toBe(true);
    expect(productSchema.safeParse({ ...valid, gstRate: '100' }).success).toBe(true);
    expect(messageFor({ ...valid, gstRate: '100.5' }, 'gstRate')).toBeTruthy();
    expect(messageFor({ ...valid, hsnCode: '123' }, 'hsnCode')).toBe('HSN/SAC must be 4-8 digits');
    expect(messageFor({ ...valid, hsnCode: '123456789' }, 'hsnCode')).toBeTruthy();
  });
});

describe('product form mapping', () => {
  const product: Product = { id: 4, name: 'Steel Bottle', description: null, sku: 'SB-1', category: null, sellingPrice: 499.5, purchasePrice: 300, gstRate: 18, hsnCode: null, unit: 'pcs', isActive: true, businessIds: [7] };

  it('round-trips a product through the form, turning nulls into empty strings', () => {
    expect(productToForm(product)).toEqual({ name: 'Steel Bottle', sku: 'SB-1', category: '', description: '', sellingPrice: '499.5', purchasePrice: '300', gstRate: '18', hsnCode: '', unit: 'pcs' });
  });

  it('builds the full request: numbers, nulls for blanks, flags and the mapping', () => {
    expect(toSaveProductRequest({ ...valid, category: '  Kitchen ', description: '' }, { isActive: false, businessIds: [7, 8] })).toEqual({
      name: 'Steel Bottle', description: null, sku: 'SB-1', category: 'Kitchen', sellingPrice: 499.5, purchasePrice: 300, gstRate: 18, hsnCode: '7323', unit: 'pcs', isActive: false, businessIds: [7, 8],
    });
  });
});
