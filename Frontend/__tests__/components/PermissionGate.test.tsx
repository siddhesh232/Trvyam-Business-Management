import React from 'react';
import { Text } from 'react-native';
import { PermissionGate } from '../../src/components/feature-specific/PermissionGate';
import { RequireAdmin } from '../../src/components/feature-specific/RequireAdmin';
import { initialBusinessState } from '../../src/store/reducers/businessReducer';
import type { MyPermissions, PermissionKey } from '../../src/types/api';
import { PERMISSION_KEYS } from '../../src/types/api';
import { adminUser, memberUser, renderWithStore, stateFor } from '../../test-utils/renderWithProviders';

const permissionsWith = (...on: PermissionKey[]): MyPermissions => ({
  businessId: 7,
  role: 'Member',
  permissions: Object.fromEntries(PERMISSION_KEYS.map(k => [k, on.includes(k)])) as MyPermissions['permissions'],
});

const gate = (permission: PermissionKey) => (
  <PermissionGate businessId={7} permission={permission} fallback={<Text>denied</Text>}>
    <Text>allowed</Text>
  </PermissionGate>
);

describe('PermissionGate', () => {
  it('shows content to a member who holds the permission', () => {
    const state = stateFor(memberUser, { business: { ...initialBusinessState, permissionsByBusiness: { 7: permissionsWith('AddSales') } } });
    expect(renderWithStore(gate('AddSales'), state).getByText('allowed')).toBeTruthy();
  });

  it('hides content (fallback) when the permission is missing, even if others are granted', () => {
    const state = stateFor(memberUser, { business: { ...initialBusinessState, permissionsByBusiness: { 7: permissionsWith('ViewSales') } } });
    const { getByText, queryByText } = renderWithStore(gate('AddSales'), state);
    expect(getByText('denied')).toBeTruthy();
    expect(queryByText('allowed')).toBeNull();
  });

  it('denies by default while permissions have not loaded', () => {
    expect(renderWithStore(gate('ViewSales'), stateFor(memberUser)).getByText('denied')).toBeTruthy();
  });

  it("does not leak one business's permissions into another", () => {
    const state = stateFor(memberUser, { business: { ...initialBusinessState, permissionsByBusiness: { 8: { ...permissionsWith('AddSales'), businessId: 8 } } } });
    expect(renderWithStore(gate('AddSales'), state).getByText('denied')).toBeTruthy();
  });

  it('always lets the Admin through', () => {
    expect(renderWithStore(gate('GenerateInvoices'), stateFor(adminUser)).getByText('allowed')).toBeTruthy();
  });
});

describe('RequireAdmin', () => {
  it('renders only for the Admin role', () => {
    const ui = (
      <RequireAdmin fallback={<Text>members see this</Text>}>
        <Text>admin only</Text>
      </RequireAdmin>
    );
    expect(renderWithStore(ui, stateFor(adminUser)).queryByText('admin only')).toBeTruthy();
    expect(renderWithStore(ui, stateFor(memberUser)).queryByText('admin only')).toBeNull();
  });
});
