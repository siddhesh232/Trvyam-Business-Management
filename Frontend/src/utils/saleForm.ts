import type { CatalogProduct, CreateSaleRequest, SaleItemRequest, SalesOrder, UpdateSaleRequest } from '../types/api';
import { todayInIndia } from './dateUtils';
import { isRealDate } from './validation';

export const MAX_SALE_LINES = 200;

/** One line as typed. Numbers stay strings until the request is built; the server prices and totals everything. */
export interface SaleLineDraft {
  productId: number;
  name: string;
  unit: string;
  /** Display only: the catalogue price (new line) or the price on the saved sale (edit). Never used for arithmetic. */
  priceHint: number | null;
  gstRate: number | null;
  quantity: string;
  discount: string;
  /** Admin only. Empty = catalogue price. */
  priceOverride: string;
}

export interface SaleDraft {
  orderDate: string;
  orderDiscount: string;
  lines: SaleLineDraft[];
  /** Non-GST bill. */
  withoutGst?: boolean;
}

export interface SaleLineErrors {
  quantity?: string;
  discount?: string;
  priceOverride?: string;
}

export interface SaleFormErrors {
  orderDate?: string;
  orderDiscount?: string;
  lines?: string;
  line: Record<number, SaleLineErrors>;
}

export const saleMessages = {
  date: 'Enter a real date as yyyy-mm-dd',
  noLines: 'Add at least one product.',
  tooManyLines: `A sale can have at most ${MAX_SALE_LINES} lines.`,
  quantityRequired: 'Enter a quantity',
  quantity: 'Quantity must be more than 0 (up to 3 decimals)',
  amount: 'Enter an amount of 0 or more (up to 2 decimals)',
} as const;

const decimal = (max: number) => new RegExp(`^(\\d+(\\.\\d{1,${max}})?|\\.\\d{1,${max}})$`);
const QUANTITY = decimal(3);
const AMOUNT = decimal(2);

export function emptySaleDraft(): SaleDraft {
  return { orderDate: todayInIndia(), orderDiscount: '', lines: [] };
}

export function lineFromProduct(product: CatalogProduct): SaleLineDraft {
  return { productId: product.id, name: product.name, unit: product.unit, priceHint: product.sellingPrice, gstRate: product.gstRate, quantity: '1', discount: '', priceOverride: '' };
}

/**
 * Edit form from a saved sale. The server stores each line's discount as its own discount PLUS its share of the order
 * discount, and the split cannot be recovered, so the combined figure goes on the line and the order discount starts at 0.
 * Saving that gives the same taxable values and totals.
 */
export function draftFromOrder(order: SalesOrder, isAdmin: boolean): SaleDraft {
  return {
    orderDate: order.orderDate,
    orderDiscount: '',
    withoutGst: order.items.length > 0 && order.items.every(item => item.gstRate === 0),
    lines: order.items.map(item => ({
      productId: item.productId,
      name: item.productName,
      unit: item.unit,
      priceHint: item.unitPrice,
      gstRate: item.gstRate,
      quantity: String(item.quantity),
      discount: item.discountAmount > 0 ? String(item.discountAmount) : '',
      priceOverride: isAdmin ? String(item.unitPrice) : '',
    })),
  };
}

export function validateSale(draft: SaleDraft, options: { isAdmin: boolean }): SaleFormErrors | null {
  const errors: SaleFormErrors = { line: {} };
  if (!isRealDate(draft.orderDate.trim())) {
    errors.orderDate = saleMessages.date;
  }
  if (draft.orderDiscount.trim() !== '' && !AMOUNT.test(draft.orderDiscount.trim())) {
    errors.orderDiscount = saleMessages.amount;
  }
  if (draft.lines.length === 0) {
    errors.lines = saleMessages.noLines;
  } else if (draft.lines.length > MAX_SALE_LINES) {
    errors.lines = saleMessages.tooManyLines;
  }
  draft.lines.forEach(line => {
    const e: SaleLineErrors = {};
    const quantity = line.quantity.trim();
    if (quantity === '') {
      e.quantity = saleMessages.quantityRequired;
    } else if (!QUANTITY.test(quantity) || Number(quantity) <= 0) {
      e.quantity = saleMessages.quantity;
    }
    if (line.discount.trim() !== '' && !AMOUNT.test(line.discount.trim())) {
      e.discount = saleMessages.amount;
    }
    if (options.isAdmin && line.priceOverride.trim() !== '' && !AMOUNT.test(line.priceOverride.trim())) {
      e.priceOverride = saleMessages.amount;
    }
    if (Object.keys(e).length > 0) {
      errors.line[line.productId] = e;
    }
  });
  const clean = !errors.orderDate && !errors.orderDiscount && !errors.lines && Object.keys(errors.line).length === 0;
  return clean ? null : errors;
}

const num = (value: string) => (value.trim() === '' ? 0 : Number(value.trim()));

function toItems(draft: SaleDraft, isAdmin: boolean): SaleItemRequest[] {
  return draft.lines.map(line => ({
    productId: line.productId,
    quantity: Number(line.quantity.trim()),
    // Members always sell at the catalogue price; only the Admin may send an override.
    unitPrice: isAdmin && line.priceOverride.trim() !== '' ? Number(line.priceOverride.trim()) : null,
    itemDiscount: num(line.discount),
  }));
}

export function toCreateSaleRequest(draft: SaleDraft, customerId: number, isAdmin: boolean): CreateSaleRequest {
  return { customerId, orderDate: draft.orderDate.trim(), items: toItems(draft, isAdmin), orderDiscount: num(draft.orderDiscount), ...(draft.withoutGst ? { withoutGst: true } : {}) };
}

export function toUpdateSaleRequest(draft: SaleDraft, isAdmin: boolean): UpdateSaleRequest {
  return { orderDate: draft.orderDate.trim(), items: toItems(draft, isAdmin), orderDiscount: num(draft.orderDiscount), ...(draft.withoutGst ? { withoutGst: true } : {}) };
}

/** The server reports problems under names like "items" or "Items[0].Quantity"; the form shows the first one it can. */
export function firstServerMessage(fieldErrors: Record<string, string[]> | null | undefined): string | undefined {
  const first = fieldErrors ? Object.values(fieldErrors).find(list => list.length > 0) : undefined;
  return first?.[0];
}
