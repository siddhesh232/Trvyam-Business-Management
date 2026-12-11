import React from 'react';
import { strings } from '../../constants/strings';
import { useAppSelector } from '../../store/hooks';
import { selectCanAny } from '../../store/selectors/businessSelectors';
import type { PermissionKey } from '../../types/api';
import { ModuleTileGrid, ModuleTileItem } from '../cards/ModuleTile';

/** Anyone holding one of these can open the expense list (mirrors the server rule in ExpenseService.ListAsync). */
/** Anyone holding one of these can open the customer screen (list needs View, the add flow needs Add). */
export const CUSTOMER_ENTRY_PERMISSIONS: readonly PermissionKey[] = ['ViewCustomers', 'AddCustomers'];

export const EXPENSE_ENTRY_PERMISSIONS: readonly PermissionKey[] = ['ViewExpenseTotal', 'ViewMemberWiseExpenses', 'AddExpenses'];

interface BusinessModulesCardProps {
  businessId: number;
  onOpenExpenses: () => void;
  onOpenCatalog?: () => void;
  onOpenCustomers?: () => void;
  onOpenSales?: () => void;
  onOpenInvoices?: () => void;
}

/** Entry points to the business modules, as a grid of cards. Cards appear only for what the caller may use (the API still enforces it). */
export function BusinessModulesCard({ businessId, onOpenExpenses, onOpenCatalog, onOpenCustomers, onOpenSales, onOpenInvoices }: BusinessModulesCardProps) {
  const canExpenses = useAppSelector(selectCanAny(businessId, EXPENSE_ENTRY_PERMISSIONS));
  const canCatalog = useAppSelector(selectCanAny(businessId, ['ViewProducts', 'AddProducts', 'EditProducts']));
  const canCustomers = useAppSelector(selectCanAny(businessId, CUSTOMER_ENTRY_PERMISSIONS));
  const canSales = useAppSelector(selectCanAny(businessId, ['ViewSales']));
  const canInvoices = useAppSelector(selectCanAny(businessId, ['ViewInvoices']));
  if (!canExpenses && !(canCatalog && onOpenCatalog) && !(canCustomers && onOpenCustomers) && !(canSales && onOpenSales) && !(canInvoices && onOpenInvoices)) {
    return null;
  }
  const items: ModuleTileItem[] = [];
  if (canCustomers && onOpenCustomers) {
    items.push({ key: 'customers', title: strings.modules.customers, hint: strings.modules.customersHint, icon: 'users', onPress: onOpenCustomers, testID: 'open-customers' });
  }
  if (canCatalog && onOpenCatalog) {
    items.push({ key: 'catalog', title: strings.modules.catalog, hint: strings.modules.catalogHint, icon: 'package', onPress: onOpenCatalog, testID: 'open-catalog' });
  }
  if (canSales && onOpenSales) {
    items.push({ key: 'sales', title: strings.modules.sales, hint: strings.modules.salesHint, icon: 'cart', onPress: onOpenSales, testID: 'open-sales' });
  }
  if (canInvoices && onOpenInvoices) {
    items.push({ key: 'invoices', title: strings.modules.invoices, hint: strings.modules.invoicesHint, icon: 'file', onPress: onOpenInvoices, testID: 'open-invoices' });
  }
  if (canExpenses) {
    items.push({ key: 'expenses', title: strings.modules.expenses, hint: strings.modules.expensesHint, icon: 'wallet', onPress: onOpenExpenses, testID: 'open-expenses' });
  }
  return <ModuleTileGrid items={items} testID="business-modules" />;
}
