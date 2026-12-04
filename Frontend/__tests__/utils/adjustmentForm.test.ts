import { adjustmentMessages, emptyAdjustmentDraft, forcedDirection, toCreateAdjustmentRequest, validateAdjustment, withType } from '../../src/utils/adjustmentForm';

const ok = { ...emptyAdjustmentDraft(), adjustmentDate: '2026-12-02', amount: '250.5', description: 'Scrap sale' };

describe('adjustment form', () => {
  it('starts as other income that increases profit', () => {
    const d = emptyAdjustmentDraft();
    expect([d.type, d.direction]).toEqual(['OtherIncome', 'IncreasesProfit']);
  });

  it('fixes the direction for other income and loss, and leaves it free for adjustment', () => {
    expect(forcedDirection('OtherIncome')).toBe('IncreasesProfit');
    expect(forcedDirection('Loss')).toBe('DecreasesProfit');
    expect(forcedDirection('Adjustment')).toBeNull();
    expect(withType(ok, 'Loss').direction).toBe('DecreasesProfit');
    expect(withType({ ...ok, direction: 'DecreasesProfit' }, 'Adjustment').direction).toBe('DecreasesProfit');
  });

  it('accepts a valid form', () => {
    expect(validateAdjustment(ok)).toBeNull();
  });

  it.each(['0', '', 'abc', '1.234', '-5'])('rejects the amount %p', amount => {
    expect(validateAdjustment({ ...ok, amount })?.amount).toBe(adjustmentMessages.amount);
  });

  it('checks the date and the description', () => {
    expect(validateAdjustment({ ...ok, adjustmentDate: '2026-13-01' })?.adjustmentDate).toBe(adjustmentMessages.date);
    expect(validateAdjustment({ ...ok, description: '   ' })?.description).toBe(adjustmentMessages.descriptionRequired);
    expect(validateAdjustment({ ...ok, description: 'x'.repeat(401) })?.description).toBe(adjustmentMessages.descriptionLong);
    expect(validateAdjustment({ ...ok, description: 'x'.repeat(400) })).toBeNull();
  });

  it('sends trimmed values and the direction the type requires', () => {
    expect(toCreateAdjustmentRequest({ ...ok, type: 'Loss', direction: 'IncreasesProfit', adjustmentDate: ' 2026-12-02 ', description: '  Theft ' })).toEqual({ adjustmentDate: '2026-12-02', type: 'Loss', direction: 'DecreasesProfit', amount: 250.5, description: 'Theft' });
    expect(toCreateAdjustmentRequest({ ...ok, type: 'Adjustment', direction: 'DecreasesProfit' }).direction).toBe('DecreasesProfit');
  });
});
