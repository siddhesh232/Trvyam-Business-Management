import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../constants/colors';
import { BusinessDetailScreen } from '../screens/Business/BusinessDetailScreen';
import { BusinessListScreen } from '../screens/Business/BusinessListScreen';
import { BusinessFormScreen } from '../screens/BusinessAdmin/BusinessFormScreen';
import { BusinessTeamScreen } from '../screens/BusinessAdmin/BusinessTeamScreen';
import { MemberPermissionsScreen } from '../screens/BusinessAdmin/MemberPermissionsScreen';
import { AdminCustomerFormScreen } from '../screens/Customers/AdminCustomerFormScreen';
import { AllCustomersScreen } from '../screens/Customers/AllCustomersScreen';
import { CustomerFormScreen } from '../screens/Customers/CustomerFormScreen';
import { CustomerListScreen } from '../screens/Customers/CustomerListScreen';
import { ExpenseByMemberScreen } from '../screens/Expenses/ExpenseByMemberScreen';
import { ExpenseFormScreen } from '../screens/Expenses/ExpenseFormScreen';
import { ExpenseListScreen } from '../screens/Expenses/ExpenseListScreen';
import { BusinessCatalogScreen } from '../screens/Products/BusinessCatalogScreen';
import { BusinessProductFormScreen } from '../screens/Products/BusinessProductFormScreen';
import { NotificationsScreen } from '../screens/Notifications/NotificationsScreen';
import { InvoiceDetailScreen } from '../screens/Invoices/InvoiceDetailScreen';
import { InvoiceListScreen } from '../screens/Invoices/InvoiceListScreen';
import { AdjustmentFormScreen } from '../screens/Adjustments/AdjustmentFormScreen';
import { AdjustmentListScreen } from '../screens/Adjustments/AdjustmentListScreen';
import { ReturnFormScreen } from '../screens/Returns/ReturnFormScreen';
import { ReturnListScreen } from '../screens/Returns/ReturnListScreen';
import { PaymentFormScreen } from '../screens/Payments/PaymentFormScreen';
import { PaymentListScreen } from '../screens/Payments/PaymentListScreen';
import { SaleDetailScreen } from '../screens/Sales/SaleDetailScreen';
import { SaleFormScreen } from '../screens/Sales/SaleFormScreen';
import { SaleListScreen } from '../screens/Sales/SaleListScreen';
import { strings } from '../constants/strings';
import type { BusinessStackParamList } from './types';

const Stack = createNativeStackNavigator<BusinessStackParamList>();

export function BusinessNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.background }, headerShadowVisible: false, headerTintColor: colors.primary, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="BusinessList" component={BusinessListScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: strings.notifications.title }} />
      <Stack.Screen name="BusinessDetail" component={BusinessDetailScreen} options={({ route }) => ({ title: route.params.name ?? 'Business' })} />
      <Stack.Screen name="ExpenseList" component={ExpenseListScreen} options={{ title: strings.expenses.title }} />
      <Stack.Screen name="ExpenseByMember" component={ExpenseByMemberScreen} options={{ title: strings.expenses.memberWise }} />
      <Stack.Screen name="ExpenseForm" component={ExpenseFormScreen} options={({ route }) => ({ title: route.params.expenseId ? strings.expenses.edit : strings.expenses.add })} />
      <Stack.Screen name="SaleList" component={SaleListScreen} options={{ title: strings.sales.title }} />
      <Stack.Screen name="SaleDetail" component={SaleDetailScreen} options={{ title: strings.sales.detailTitle }} />
      <Stack.Screen name="SaleForm" component={SaleFormScreen} options={({ route }) => ({ title: route.params.saleId ? strings.sales.edit : strings.sales.add })} />
      <Stack.Screen name="PaymentList" component={PaymentListScreen} options={{ title: strings.payments.title }} />
      <Stack.Screen name="PaymentForm" component={PaymentFormScreen} options={({ route }) => ({ title: route.params.paymentId ? strings.payments.edit : strings.payments.record })} />
      <Stack.Screen name="AdjustmentList" component={AdjustmentListScreen} options={{ title: strings.adjustments.title }} />
      <Stack.Screen name="AdjustmentForm" component={AdjustmentFormScreen} options={{ title: strings.adjustments.add }} />
      <Stack.Screen name="ReturnList" component={ReturnListScreen} options={{ title: strings.returns.title }} />
      <Stack.Screen name="ReturnForm" component={ReturnFormScreen} options={{ title: strings.returns.add }} />
      <Stack.Screen name="InvoiceList" component={InvoiceListScreen} options={{ title: strings.invoices.title }} />
      <Stack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} options={{ title: strings.invoices.detailTitle }} />
      <Stack.Screen name="BusinessCatalog" component={BusinessCatalogScreen} options={{ title: strings.products.catalogTitle }} />
      <Stack.Screen name="BusinessProductForm" component={BusinessProductFormScreen} options={({ route }) => ({ title: route.params.productId ? strings.products.edit : strings.products.add })} />
      <Stack.Screen name="AllCustomers" component={AllCustomersScreen} options={{ title: strings.customers.allTitle }} />
      <Stack.Screen name="AdminCustomerForm" component={AdminCustomerFormScreen} options={{ title: strings.customers.edit }} />
      <Stack.Screen name="CustomerList" component={CustomerListScreen} options={{ title: strings.customers.title }} />
      <Stack.Screen name="CustomerForm" component={CustomerFormScreen} options={({ route }) => ({ title: route.params.customerId ? strings.customers.edit : strings.customers.add })} />
      <Stack.Screen name="BusinessForm" component={BusinessFormScreen} options={({ route }) => ({ title: route.params.businessId ? strings.businessAdmin.edit : strings.businessAdmin.add })} />
      <Stack.Screen name="BusinessTeam" component={BusinessTeamScreen} options={{ title: strings.businessAdmin.teamTitle }} />
      <Stack.Screen name="MemberPermissions" component={MemberPermissionsScreen} options={{ title: strings.businessAdmin.permissionsTitle }} />
    </Stack.Navigator>
  );
}
