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
  'AddProducts',
  'EditProducts',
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

export interface BusinessMember {
  userId: number;
  name: string;
  username: string;
  role: UserRole;
  assignedAt: string;
}

export interface BusinessDetail {
  id: number;
  name: string;
  description?: string | null;
  gstNumber?: string | null;
  category?: string | null;
  logoUrl?: string | null;
  addressLine?: string | null;
  stateCode?: string | null;
  isActive: boolean;
  members: BusinessMember[];
  phone?: string | null;
  email?: string | null;
  /** A logo / signature image is stored on the server (GET /businesses/{id}/images/logo | signature). */
  hasLogo?: boolean;
  hasSignature?: boolean;
}

export interface RecentSale {
  id: number;
  orderDate: string;
  customerName: string;
  finalAmount: number;
}

export interface ExpenseItem {
  id: number;
  expenseDate: string;
  name: string;
  totalAmount: number;
  purchasedByName: string;
  createdByName: string;
}

export interface MemberExpenseRow {
  userId: number;
  name: string;
  totalAmount: number;
  count: number;
}

/** Member-wise totals (dashboard section and `/expenses/by-member`). Per-member data exists only for callers with ViewMemberWiseExpenses. */
export interface ExpenseByMember {
  businessId?: number;
  /** `PurchasedBy` or `CreatedBy`. */
  basis: string;
  basisLabel: string;
  from?: string | null;
  to?: string | null;
  grandTotal: number;
  rows: MemberExpenseRow[];
}

/** Sections the caller may not see are ABSENT (the API omits nulls), never zero-filled. */
export interface BusinessDashboard {
  businessId: number;
  businessName: string;
  from?: string | null;
  to?: string | null;
  totalCustomers: number;
  sales?: SalesFigures;
  payments?: PaymentFigures;
  expenses?: ExpenseFigures;
  profit?: ProfitFigures;
  expenseByMember?: ExpenseByMember;
  recentSales?: RecentSale[];
  recentExpenses?: ExpenseItem[];
}

export interface DateRange {
  from?: string;
  to?: string;
}

/** A full expense record from /businesses/{id}/expenses (canEdit/canDelete are computed by the server for the caller). */
export interface Expense {
  id: number;
  businessId: number;
  expenseDate: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  inputGstAmount: number;
  isInputGstEligible: boolean;
  purchasedByUserId: number;
  purchasedByName: string;
  createdByUserId: number;
  createdByName: string;
  createdAt: string;
  canEdit: boolean;
  canDelete: boolean;
}

export interface SaveExpenseRequest {
  expenseDate: string;
  name: string;
  quantity: number;
  unitPrice: number;
  /** Omit/null = the server decides (the caller on create, the existing purchaser on update). Only Admin may choose someone else. */
  purchasedByUserId?: number | null;
  inputGstAmount: number;
  isInputGstEligible: boolean;
}

export interface ExpenseSummary {
  businessId: number;
  from?: string | null;
  to?: string | null;
  totalAmount: number;
  count: number;
  eligibleInputGst: number;
}

export type ExpenseBasis = 'PurchasedBy' | 'CreatedBy';

/** A team member as returned by /users (Admin only). */
export interface Member {
  id: number;
  name: string;
  username: string;
  role: UserRole;
  mobile: string;
  email?: string | null;
  dateOfBirth?: string | null;
  avatarUrl?: string | null;
  isActive: boolean;
  businessIds: number[];
}
export interface CreateMemberRequest {
  role: 'Member' | 'Employee';
  name: string;
  username: string;
  mobile: string;
  email?: string | null;
  password: string;
  businessIds: number[];
}
/** PUT replaces every field: unchanged values (dateOfBirth, avatarUrl) must be sent back or they are cleared. */
/** Admin edits their own profile. The server replaces every field, so the avatar link is sent back as it is. */
export interface UpdateProfileRequest {
  name: string;
  mobile: string;
  email: string;
  avatarUrl: string | null;
}

export interface UpdateMemberRequest {
  name: string;
  mobile: string;
  email?: string | null;
  dateOfBirth?: string | null;
  avatarUrl?: string | null;
  isActive: boolean;
  businessIds: number[];
}

/** Effective flags for one member in one business, keyed like `MyPermissions` (the wire form `canViewBusiness` is converted in utils/permissions.ts). */
export type MemberPermissions = Record<PermissionKey, boolean>;

export interface CreateBusinessRequest {
  name: string;
  description?: string | null;
  gstNumber?: string | null;
  category?: string | null;
  logoUrl?: string | null;
  addressLine?: string | null;
  stateCode?: string | null;
  memberIds: number[];
  employeeIds: number[];
  phone?: string | null;
  email?: string | null;
}
/** PUT replaces every field: logoUrl is not editable in the app, so the existing value is sent back. */
export interface UpdateBusinessRequest {
  name: string;
  description?: string | null;
  gstNumber?: string | null;
  category?: string | null;
  logoUrl?: string | null;
  addressLine?: string | null;
  stateCode?: string | null;
  isActive: boolean;
  phone?: string | null;
  email?: string | null;
}
export type BusinessImageKind = 'logo' | 'signature';
export interface SetBusinessMembersRequest {
  memberIds: number[];
  employeeIds: number[];
}

/** Full catalogue record. Admin only: it carries the cost (purchase) price and the business mapping. */
export interface Product {
  id: number;
  name: string;
  description?: string | null;
  sku: string;
  category?: string | null;
  sellingPrice: number;
  purchasePrice: number;
  gstRate: number;
  hsnCode?: string | null;
  unit: string;
  isActive: boolean;
  businessIds: number[];
  /** Units in stock; null = stock not tracked. */
  stockQuantity?: number | null;
}

/** What a member sees for a business: no cost price, no mapping. */
export interface CatalogProduct {
  id: number;
  name: string;
  description?: string | null;
  sku: string;
  category?: string | null;
  sellingPrice: number;
  gstRate: number;
  hsnCode?: string | null;
  unit: string;
  /** Units in stock; null = stock not tracked. */
  stockQuantity?: number | null;
}

/** PUT replaces every field, so edits send the full record. `businessIds` replaces the mapping when present. */
export interface SaveProductRequest {
  name: string;
  description: string | null;
  sku: string;
  category: string | null;
  sellingPrice: number;
  purchasePrice: number;
  gstRate: number;
  hsnCode: string | null;
  unit: string;
  isActive: boolean;
  businessIds: number[];
  /** Null = do not track stock. */
  stockQuantity: number | null;
}

/** A member adding (AddProducts) or editing (EditProducts) a product of one business. `purchasePrice` is used only when adding. */
export interface MemberSaveProductRequest {
  name: string;
  description: string | null;
  sku: string;
  category: string | null;
  sellingPrice: number;
  gstRate: number;
  hsnCode: string | null;
  unit: string;
  stockQuantity: number | null;
  purchasePrice?: number | null;
}

export interface ProductCategory {
  id: number;
  name: string;
}

/** A customer of the shared (global) database. `businessIds` lists only the tags the caller may see. */
export interface Customer {
  id: number;
  mobile: string;
  name: string;
  address?: string | null;
  stateCode?: string | null;
  gstin?: string | null;
  createdAt: string;
  businessIds: number[];
  /** YYYY-MM-DD */
  dateOfBirth?: string | null;
}

/** Find-or-create by mobile number, then tag the business. Name is needed only when the mobile is new. */
export interface ResolveCustomerRequest {
  mobile: string;
  name: string | null;
  address: string | null;
  stateCode: string | null;
  gstin: string | null;
  dateOfBirth?: string | null;
}

export interface ResolveCustomerResponse {
  customer: Customer;
  created: boolean;
  newlyLinked: boolean;
}

export interface UpdateCustomerRequest {
  name: string;
  address: string | null;
  stateCode: string | null;
  gstin: string | null;
  dateOfBirth?: string | null;
}

export type PaymentStatus = 'Unpaid' | 'PartiallyPaid' | 'Paid';

/** One row of the sales list. All money comes from the server. */
export interface SalesListItem {
  id: number;
  orderDate: string;
  customerId: number;
  customerName: string;
  customerMobile: string;
  finalAmount: number;
  totalReceived: number;
  outstanding: number;
  paymentStatus: PaymentStatus;
  createdBy: number;
  createdByName: string;
  itemCount: number;
}

export interface SalesCustomer {
  id: number;
  name: string;
  mobile: string;
  address?: string | null;
  stateCode?: string | null;
  gstin?: string | null;
}

export interface SalesItem {
  id: number;
  productId: number;
  productName: string;
  hsnCode: string | null;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountAmount: number;
  gstRate: number;
  taxableAmount: number;
  gstAmount: number;
  totalAmount: number;
}

export interface SalesOrder {
  id: number;
  businessId: number;
  orderDate: string;
  customer: SalesCustomer;
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  gstAmount: number;
  finalAmount: number;
  placeOfSupplyState: string | null;
  totalReceived: number;
  outstanding: number;
  paymentStatus: PaymentStatus;
  invoiceId: number | null;
  createdBy: number;
  createdByName: string;
  createdAt: string;
  items: SalesItem[];
  canEdit: boolean;
  canDelete: boolean;
  returnedAmount: number;
  netAmount: number;
  refundDue: number;
}

/** `unitPrice` is an Admin-only override; members always sell at the catalogue price and send null. */
export interface SaleItemRequest {
  productId: number;
  quantity: number;
  unitPrice: number | null;
  itemDiscount: number;
}

export interface CreateSaleRequest {
  withoutGst?: boolean;
  customerId: number;
  orderDate: string;
  items: SaleItemRequest[];
  orderDiscount: number;
}

export interface UpdateSaleRequest {
  withoutGst?: boolean;
  orderDate: string;
  items: SaleItemRequest[];
  orderDiscount: number;
}

export const PAYMENT_MODES = ['Cash', 'Upi', 'BankTransfer', 'Cheque', 'Card', 'Other'] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export interface PaymentRecord {
  id: number;
  salesOrderId: number;
  paymentDate: string;
  amount: number;
  paymentMode: PaymentMode;
  transactionReference: string | null;
  receivedBy: number;
  receivedByName: string;
  notes: string | null;
  /** Reversed payments stay in the history but are not counted. */
  status: 'Valid' | 'Reversed';
  reversedAt: string | null;
  reversedByName: string | null;
  reversalReason: string | null;
  createdAt: string;
  canEdit: boolean;
  canReverse: boolean;
}

/** Received, outstanding and status are the server's figures (calculated against the amount due after returns). */
export interface PaymentHistory {
  salesOrderId: number;
  finalAmount: number;
  totalReceived: number;
  outstanding: number;
  paymentStatus: PaymentStatus;
  payments: PaymentRecord[];
  returnedAmount: number;
  netAmount: number;
  refundDue: number;
}

export interface SavePaymentRequest {
  paymentDate: string;
  amount: number;
  paymentMode: PaymentMode;
  transactionReference: string | null;
  notes: string | null;
}

export interface ReversePaymentRequest {
  reason: string;
}

export type InvoiceStatus = 'Issued' | 'Cancelled' | 'Amended';

export interface InvoiceParty {
  name: string;
  gstin: string | null;
  address: string | null;
  stateCode: string | null;
  mobile: string | null;
}

export interface InvoiceLine {
  no: number;
  description: string;
  hsn: string | null;
  quantity: number;
  unit: string;
  unitPrice: number;
  discount: number;
  taxable: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

/** Frozen copy of everything printed on the invoice; later edits to the business, customer or catalogue never change it. */
export interface InvoiceSnapshot {
  docTitle: string;
  invoiceNumber: string;
  invoiceDate: string;
  seller: InvoiceParty;
  buyer: InvoiceParty;
  placeOfSupplyState: string | null;
  isInterState: boolean;
  lines: InvoiceLine[];
  subtotal: number;
  totalDiscount: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  grandTotal: number;
  salesOrderId: number;
  orderDate: string;
  originalInvoiceNumber: string | null;
}

export interface InvoiceListItem {
  id: number;
  invoiceNumber: string;
  invoiceDate: string;
  docType: string;
  status: InvoiceStatus;
  salesOrderId: number;
  customerName: string;
  grandTotal: number;
}

export interface Invoice {
  id: number;
  businessId: number;
  docType: string;
  invoiceNumber: string;
  invoiceDate: string;
  financialYear: string;
  status: InvoiceStatus;
  isInterState: boolean;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  grandTotal: number;
  salesOrderId: number;
  originalInvoiceId: number | null;
  cancelReason: string | null;
  issuedAt: string;
  issuedByName: string;
  snapshot: InvoiceSnapshot;
}

export interface CancelInvoiceRequest {
  reason: string;
}

export interface SalesReturnItem {
  salesOrderItemId: number;
  productName: string;
  quantity: number;
  taxableAmount: number;
  gstAmount: number;
}

/** `creditNoteId` is set when the sale had an issued tax invoice: the server issues a credit note automatically. */
export interface SalesReturn {
  id: number;
  salesOrderId: number;
  returnDate: string;
  taxableAmount: number;
  gstAmount: number;
  totalAmount: number;
  reason: string | null;
  status: string;
  createdByName: string;
  createdAt: string;
  items: SalesReturnItem[];
  creditNoteId: number | null;
  creditNoteNumber: string | null;
}

export interface CreateReturnRequest {
  returnDate: string;
  reason: string | null;
  items: { salesOrderItemId: number; quantity: number }[];
}

export const ADJUSTMENT_TYPES = ['OtherIncome', 'Loss', 'Adjustment'] as const;
export type AdjustmentType = (typeof ADJUSTMENT_TYPES)[number];
export type AdjustmentDirection = 'IncreasesProfit' | 'DecreasesProfit';

export interface Adjustment {
  id: number;
  businessId: number;
  adjustmentDate: string;
  type: AdjustmentType;
  direction: AdjustmentDirection;
  amount: number;
  /** Positive when it increases profit, negative when it decreases it (the server's figure). */
  signedAmount: number;
  description: string;
  createdByName: string;
  createdAt: string;
}

export interface CreateAdjustmentRequest {
  adjustmentDate: string;
  type: AdjustmentType;
  direction: AdjustmentDirection;
  amount: number;
  description: string;
}

export const AUDIT_ACTIONS = ['Create', 'Update', 'Delete', 'Reverse', 'Cancel', 'Login', 'PermissionChange'] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/** `oldValues` / `newValues` are JSON text written by the server. */
export interface AuditLogEntry {
  id: number;
  occurredAt: string;
  userId: number | null;
  userName: string | null;
  businessId: number | null;
  entityName: string;
  entityId: number;
  action: AuditAction;
  oldValues: string | null;
  newValues: string | null;
  ipAddress: string | null;
}

export interface LowStockNotice {
  productId: number;
  productName: string;
  stockQuantity: number;
  unit: string;
  businessId: number;
}

export interface PaymentDueNotice {
  businessId: number;
  businessName: string;
  saleId: number;
  customerName: string;
  outstanding: number;
  since: string;
  days: number;
}

export interface Notifications {
  lowStock: LowStockNotice[];
  paymentsDue: PaymentDueNotice[];
}
