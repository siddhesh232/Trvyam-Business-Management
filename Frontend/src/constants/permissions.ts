import type { PermissionKey } from '../types/api';

export interface PermissionOption {
  key: PermissionKey;
  label: string;
}
export interface PermissionGroup {
  title: string;
  options: PermissionOption[];
}

/** How the 23 flags are grouped and worded in the permissions editor. Every PERMISSION_KEY appears exactly once (tested). */
export const PERMISSION_GROUPS: PermissionGroup[] = [
  { title: 'Business', options: [{ key: 'ViewBusiness', label: 'See this business' }] },
  {
    title: 'Customers',
    options: [
      { key: 'ViewCustomers', label: 'View customers' },
      { key: 'AddCustomers', label: 'Add customers' },
      { key: 'EditCustomers', label: 'Edit customers' },
    ],
  },
  {
    title: 'Products',
    options: [
      { key: 'ViewProducts', label: 'View products' },
      { key: 'AddProducts', label: 'Add products' },
      { key: 'EditProducts', label: 'Edit products' },
    ],
  },
  {
    title: 'Sales',
    options: [
      { key: 'ViewSales', label: 'View sales' },
      { key: 'AddSales', label: 'Add sales' },
      { key: 'EditOwnSales', label: 'Edit own sales' },
      { key: 'DeleteOwnSales', label: 'Delete own sales' },
    ],
  },
  {
    title: 'Expenses',
    options: [
      { key: 'ViewExpenseTotal', label: 'See expense totals' },
      { key: 'AddExpenses', label: 'Add expenses' },
      { key: 'EditOwnExpenses', label: 'Edit own expenses' },
      { key: 'DeleteOwnExpenses', label: 'Delete own expenses' },
      { key: 'ViewMemberWiseExpenses', label: "See everyone's expenses (member-wise)" },
    ],
  },
  {
    title: 'Payments',
    options: [
      { key: 'RecordPayments', label: 'Record payments' },
      { key: 'ViewPayments', label: 'View payments' },
      { key: 'EditOwnPayments', label: 'Edit own payments' },
      { key: 'DeleteOwnPayments', label: 'Delete own payments' },
    ],
  },
  {
    title: 'Invoices',
    options: [
      { key: 'GenerateInvoices', label: 'Generate invoices' },
      { key: 'ViewInvoices', label: 'View invoices' },
    ],
  },
  { title: 'Reports', options: [{ key: 'ViewReports', label: 'View reports' }] },
];
