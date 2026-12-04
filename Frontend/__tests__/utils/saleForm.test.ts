import type { CatalogProduct, SalesOrder } from '../../src/types/api';
import { draftFromOrder, emptySaleDraft, firstServerMessage, lineFromProduct, MAX_SALE_LINES, SaleDraft, toCreateSaleRequest, toUpdateSaleRequest, validateSale } from '../../src/utils/saleForm';

const rod: CatalogProduct = { id: 3, name: 'Steel Rod', sku: 'SR-1', sellingPrice: 440, gstRate: 18, unit: 'kg', hsnCode: '7214' };
const draftWith = (over: Partial<SaleDraft['lines'][number]> = {}, top: Partial<SaleDraft> = {}): SaleDraft => ({ orderDate: '2026-11-20', orderDiscount: '', lines: [{ ...lineFromProduct(rod), ...over }], ...top });
const member = { isAdmin: false };
const admin = { isAdmin: true };

describe('validateSale', () => {
  it('accepts a normal draft', () => {
    expect(validateSale(draftWith(), member)).toBeNull();
  });

  it('needs at least one line and a real date', () => {
    const errors = validateSale({ ...emptySaleDraft(), orderDate: '2026-02-30' }, member);
    expect(errors?.lines).toBe('Add at least one product.');
    expect(errors?.orderDate).toBeTruthy();
  });

  it('limits a sale to 200 lines', () => {
    const lines = Array.from({ length: MAX_SALE_LINES + 1 }, (_, i) => ({ ...lineFromProduct(rod), productId: i + 1 }));
    expect(validateSale({ ...emptySaleDraft(), lines }, member)?.lines).toBe('A sale can have at most 200 lines.');
  });

  it.each([['', true], ['0', true], ['-1', true], ['abc', true], ['1.2345', true], ['1.', true], ['2', false], ['0.5', false], ['.5', false], ['2.125', false]])('quantity %j invalid=%s', (quantity, invalid) => {
    expect(Boolean(validateSale(draftWith({ quantity }), member)?.line[3]?.quantity)).toBe(invalid);
  });

  it.each([['', false], ['0', false], ['10.50', false], ['10.505', true], ['-5', true], ['x', true]])('discount %j invalid=%s', (discount, invalid) => {
    expect(Boolean(validateSale(draftWith({ discount }), member)?.line[3]?.discount)).toBe(invalid);
  });

  it('checks the order discount', () => {
    expect(validateSale(draftWith({}, { orderDiscount: '1.234' }), member)?.orderDiscount).toBeTruthy();
    expect(validateSale(draftWith({}, { orderDiscount: '50' }), member)).toBeNull();
  });

  it('checks a price override for an Admin only (members never send one)', () => {
    expect(validateSale(draftWith({ priceOverride: '1.999' }), admin)?.line[3]?.priceOverride).toBeTruthy();
    expect(validateSale(draftWith({ priceOverride: '1.999' }), member)).toBeNull();
  });
});

describe('requests', () => {
  it('converts typed strings and leaves every figure to the server', () => {
    const draft = draftWith({ quantity: ' 2.5 ', discount: '10' }, { orderDate: ' 2026-11-20 ', orderDiscount: '5' });
    expect(toCreateSaleRequest(draft, 5, false)).toEqual({ customerId: 5, orderDate: '2026-11-20', orderDiscount: 5, items: [{ productId: 3, quantity: 2.5, unitPrice: null, itemDiscount: 10 }] });
  });

  it('treats blank discounts as 0', () => {
    expect(toUpdateSaleRequest(draftWith(), false)).toEqual({ orderDate: '2026-11-20', orderDiscount: 0, items: [{ productId: 3, quantity: 1, unitPrice: null, itemDiscount: 0 }] });
  });

  it('sends a price override for an Admin only', () => {
    const draft = draftWith({ priceOverride: '400' });
    expect(toCreateSaleRequest(draft, 5, true).items[0].unitPrice).toBe(400);
    expect(toCreateSaleRequest(draft, 5, false).items[0].unitPrice).toBeNull();
  });

  it('treats an empty Admin override as the catalogue price', () => {
    expect(toUpdateSaleRequest(draftWith({ priceOverride: '' }), true).items[0].unitPrice).toBeNull();
  });
});

describe('draftFromOrder', () => {
  const order = {
    id: 11, businessId: 7, orderDate: '2026-11-20', customer: { id: 5, name: 'Ravi', mobile: '9876543210' }, discountAmount: 100,
    items: [
      { id: 1, productId: 3, productName: 'Steel Rod', hsnCode: '7214', quantity: 2.5, unit: 'kg', unitPrice: 440, discountAmount: 100, gstRate: 18, taxableAmount: 1000, gstAmount: 180, totalAmount: 1180 },
      { id: 2, productId: 4, productName: 'Wire', hsnCode: null, quantity: 1, unit: 'm', unitPrice: 50, discountAmount: 0, gstRate: 12, taxableAmount: 50, gstAmount: 6, totalAmount: 56 },
    ],
  } as unknown as SalesOrder;

  it('puts each line\'s combined discount on the line and starts the order discount at 0', () => {
    const draft = draftFromOrder(order, false);
    expect(draft.orderDiscount).toBe('');
    expect(draft.lines.map(l => [l.productId, l.quantity, l.discount])).toEqual([[3, '2.5', '100'], [4, '1', '']]);
    expect(validateSale(draft, member)).toBeNull();
  });

  it('keeps the sold price as the override for an Admin, and none for a member', () => {
    expect(draftFromOrder(order, true).lines.map(l => l.priceOverride)).toEqual(['440', '50']);
    expect(draftFromOrder(order, false).lines.map(l => l.priceOverride)).toEqual(['', '']);
  });

  it('uses the names on the saved sale, so a product that left the catalogue still shows', () => {
    expect(draftFromOrder(order, false).lines[0].name).toBe('Steel Rod');
  });
});

describe('firstServerMessage', () => {
  it('returns the first message, whatever the field is called', () => {
    expect(firstServerMessage({ 'Items[0].Quantity': ['Quantity must be greater than 0.'] })).toBe('Quantity must be greater than 0.');
    expect(firstServerMessage({ items: [] })).toBeUndefined();
    expect(firstServerMessage(null)).toBeUndefined();
  });
});
