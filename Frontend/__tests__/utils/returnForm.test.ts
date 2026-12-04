import type { SalesItem } from '../../src/types/api';
import { emptyReturnDraft, returnMessages, toCreateReturnRequest, validateReturn } from '../../src/utils/returnForm';

const item = (id: number): SalesItem => ({ id, productId: id, productName: `P${id}`, hsnCode: null, quantity: 5, unit: 'kg', unitPrice: 10, discountAmount: 0, gstRate: 18, taxableAmount: 50, gstAmount: 9, totalAmount: 59 });
const items = [item(1), item(2)];
const draft = (over: object = {}) => ({ ...emptyReturnDraft(), returnDate: '2026-12-02', ...over });

describe('return form', () => {
  it('starts with today and no quantities', () => {
    expect(emptyReturnDraft().quantities).toEqual({});
    expect(emptyReturnDraft().returnDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('needs at least one quantity', () => {
    expect(validateReturn(draft(), items)?.items).toBe(returnMessages.noItems);
    expect(validateReturn(draft({ quantities: { 1: '  ' } }), items)?.items).toBe(returnMessages.noItems);
  });

  it('accepts up to 3 decimals and rejects zero, text and 4 decimals, naming the line', () => {
    expect(validateReturn(draft({ quantities: { 1: '1.5' } }), items)).toBeNull();
    expect(validateReturn(draft({ quantities: { 1: '.25' } }), items)).toBeNull();
    for (const bad of ['0', 'abc', '1.2345', '-1']) {
      expect(validateReturn(draft({ quantities: { 1: '1', 2: bad } }), items)?.lines).toEqual({ 2: returnMessages.quantity });
    }
  });

  it('checks the date and the reason length', () => {
    expect(validateReturn(draft({ returnDate: '2026-02-30', quantities: { 1: '1' } }), items)?.returnDate).toBe(returnMessages.date);
    expect(validateReturn(draft({ reason: 'x'.repeat(301), quantities: { 1: '1' } }), items)?.reason).toBe(returnMessages.reason);
    expect(validateReturn(draft({ reason: 'x'.repeat(300), quantities: { 1: '1' } }), items)).toBeNull();
  });

  it('sends only lines with a quantity, trimmed, and null for a blank reason', () => {
    expect(toCreateReturnRequest(draft({ returnDate: ' 2026-12-02 ', reason: '   ', quantities: { 2: ' 1.5 ', 1: '' } }), items)).toEqual({ returnDate: '2026-12-02', reason: null, items: [{ salesOrderItemId: 2, quantity: 1.5 }] });
  });
});
