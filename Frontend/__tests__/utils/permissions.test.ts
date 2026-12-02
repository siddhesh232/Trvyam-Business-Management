import { PERMISSION_GROUPS } from '../../src/constants/permissions';
import { PERMISSION_KEYS } from '../../src/types/api';
import { emptyPermissions, groupsForRole, permissionsFromWire, permissionsToWire } from '../../src/utils/permissions';

describe('permission groups', () => {
  it('list every one of the 21 flags exactly once', () => {
    const listed = PERMISSION_GROUPS.flatMap(g => g.options.map(o => o.key));
    expect(PERMISSION_KEYS).toHaveLength(21);
    expect([...listed].sort()).toEqual([...PERMISSION_KEYS].sort());
    expect(new Set(listed).size).toBe(listed.length);
  });

  it('offers Employees only the View* flags (the server ignores the rest)', () => {
    const keys = groupsForRole('Employee').flatMap(g => g.options.map(o => o.key));
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.every(k => k.startsWith('View'))).toBe(true);
    expect(groupsForRole('Employee').every(g => g.options.length > 0)).toBe(true);
    expect(groupsForRole('Member').flatMap(g => g.options)).toHaveLength(21);
  });
});

describe('wire mapping', () => {
  it('reads canXxx flags into the PermissionKey form, defaulting missing ones to false', () => {
    const p = permissionsFromWire({ canViewBusiness: true, canAddSales: true, canViewReports: false });
    expect(p.ViewBusiness).toBe(true);
    expect(p.AddSales).toBe(true);
    expect(p.ViewReports).toBe(false);
    expect(p.RecordPayments).toBe(false);
    expect(Object.keys(p)).toHaveLength(21);
  });

  it('writes all 21 canXxx flags (the server copies every flag, so none may be omitted)', () => {
    const wire = permissionsToWire({ ...emptyPermissions(), EditOwnExpenses: true });
    expect(Object.keys(wire)).toHaveLength(21);
    expect(wire.canEditOwnExpenses).toBe(true);
    expect(wire.canViewBusiness).toBe(false);
    expect(Object.keys(wire).every(k => k.startsWith('can'))).toBe(true);
  });

  it('round-trips', () => {
    const original = { ...emptyPermissions(), ViewSales: true, DeleteOwnPayments: true };
    expect(permissionsFromWire(permissionsToWire(original))).toEqual(original);
  });
});
