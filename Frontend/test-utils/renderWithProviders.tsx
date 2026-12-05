import React from 'react';
import { render } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createAppStore } from '../src/store/store';
import type { RootState } from '../src/store/reducers';
import { initialAdjustmentState } from '../src/store/reducers/adjustmentReducer';
import { initialAuditState } from '../src/store/reducers/auditReducer';
import { initialAuthState } from '../src/store/reducers/authReducer';
import { initialBusinessState } from '../src/store/reducers/businessReducer';
import { initialCustomerState } from '../src/store/reducers/customerReducer';
import { initialDashboardState } from '../src/store/reducers/dashboardReducer';
import { initialExpenseState } from '../src/store/reducers/expenseReducer';
import { initialInvoiceState } from '../src/store/reducers/invoiceReducer';
import { initialMemberState } from '../src/store/reducers/memberReducer';
import { initialPaymentState } from '../src/store/reducers/paymentReducer';
import { initialProductState } from '../src/store/reducers/productReducer';
import { initialReturnState } from '../src/store/reducers/returnReducer';
import { initialSaleState } from '../src/store/reducers/saleReducer';
import type { UserDto } from '../src/types/api';

export const adminUser: UserDto = { id: 1, name: 'Site Admin', username: 'admin', role: 'Admin', mobile: '9000000000', email: 'admin@example.test' };
export const memberUser: UserDto = { id: 2, name: 'Asha Member', username: 'asha', role: 'Member', mobile: '9876543210' };

export function stateFor(user: UserDto | null, overrides: Partial<RootState> = {}): RootState {
  return {
    adjustment: initialAdjustmentState,
    audit: initialAuditState,
    auth: { ...initialAuthState, status: user ? 'authenticated' : 'unauthenticated', user, accessToken: user ? 'access-token' : null },
    business: initialBusinessState,
    customer: initialCustomerState,
    dashboard: initialDashboardState,
    expense: initialExpenseState,
    invoice: initialInvoiceState,
    member: initialMemberState,
    payment: initialPaymentState,
    product: initialProductState,
    return: initialReturnState,
    sale: initialSaleState,
    ...overrides,
  };
}

export function renderWithStore(ui: React.ReactElement, preloaded?: Partial<RootState>) {
  const store = createAppStore(preloaded);
  const utils = render(
    <Provider store={store}>
      <SafeAreaProvider>{ui}</SafeAreaProvider>
    </Provider>,
  );
  return { store, ...utils };
}

/** Resets only the service fakes (a blanket jest.resetAllMocks() would also wipe library mocks such as safe-area-context). */
export function resetMocks(...services: object[]) {
  jest.clearAllMocks();
  services.forEach(service => Object.values(service).forEach(fn => (fn as jest.Mock).mockReset?.()));
}
