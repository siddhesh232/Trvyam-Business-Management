/** Wire types mirroring the Trvyam API (camelCase JSON; dates "yyyy-MM-dd"; enums as strings; money as numbers with 2 decimals). */

export type UserRole = 'Admin' | 'Member' | 'Employee';

export interface UserDto {
  id: number;
  name: string;
  username: string;
  role: UserRole;
  mobile: string;
  email?: string | null;
  dateOfBirth?: string | null;
  avatarUrl?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  user: UserDto;
}

export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ProblemDetails {
  status?: number;
  title?: string;
  code?: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}

export const PERMISSION_KEYS = [
  'ViewBusiness',
  'ViewCustomers',
  'AddCustomers',
  'EditCustomers',
  'ViewProducts',
  'ViewSales',
  'AddSales',
  'EditOwnSales',
  'DeleteOwnSales',
  'ViewExpenseTotal',
  'AddExpenses',
  'EditOwnExpenses',
  'DeleteOwnExpenses',
  'ViewMemberWiseExpenses',
  'RecordPayments',
  'ViewPayments',
  'EditOwnPayments',
  'DeleteOwnPayments',
  'GenerateInvoices',
  'ViewInvoices',
  'ViewReports',
] as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[number];

export interface MyPermissions {
  businessId: number;
  role: UserRole;
  permissions: Record<PermissionKey, boolean>;
}

export interface BusinessListItem {
  id: number;
  name: string;
  category?: string | null;
  logoUrl?: string | null;
  gstNumber?: string | null;
  isActive: boolean;
  memberCount: number;
}

export interface SalesFigures {
  grossSales: number;
  salesReturns: number;
  netSales: number;
  totalSalesAmount: number;
  salesCount: number;
  quantitySold: number;
  outputGst: number;
}
export interface PaymentFigures {
  amountReceived: number;
  outstandingAmount: number;
  refundsDue: number;
}
export interface ExpenseFigures {
  totalExpenses: number;
  count: number;
  eligibleInputGst: number;
  expensesNetOfInputGst: number;
}
export interface ProfitFigures {
  netSales: number;
  expensesNetOfInputGst: number;
  otherAdjustments: number;
  netProfit: number;
  outputGst: number;
  eligibleInputGst: number;
  netGstPayable: number;
  cashFlow: number;
  formula: string;
}
export interface BusinessSummaryRow {
  businessId: number;
  name: string;
  isActive: boolean;
  netSales: number;
  totalExpenses: number;
  netProfit: number;
  amountReceived: number;
  outstandingAmount: number;
}
export interface ConsolidatedDashboard {
  from?: string | null;
  to?: string | null;
  businessCount: number;
  totalCustomers: number;
  sales: SalesFigures;
  payments: PaymentFigures;
  expenses: ExpenseFigures;
  profit: ProfitFigures;
  businesses: BusinessSummaryRow[];
}

export interface LoginRequest {
  username: string;
  password: string;
}
export interface ResetPasswordRequest {
  identifier: string;
  temporaryPassword: string;
  newPassword: string;
  confirmPassword: string;
}
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
