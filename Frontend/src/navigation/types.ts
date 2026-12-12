import type { NavigatorScreenParams } from '@react-navigation/native';
import type { UserRole } from '../types/api';

export type AuthStackParamList = {
  Login: undefined;
  ForgotPassword: undefined;
  ResetPassword: { identifier?: string } | undefined;
};

export type ProfileStackParamList = {
  ProfileHome: undefined;
  ChangePassword: undefined;
  EditProfile: undefined;
  Settings: undefined;
  AuditLog: undefined;
};

export type BusinessStackParamList = {
  BusinessList: undefined;
  Notifications: undefined;
  BusinessDetail: { businessId: number; name?: string };
  ExpenseList: { businessId: number; name?: string };
  ExpenseForm: { businessId: number; expenseId?: number };
  ExpenseByMember: { businessId: number };
  SaleList: { businessId: number; name?: string };
  SaleDetail: { businessId: number; saleId: number };
  SaleForm: { businessId: number; saleId?: number };
  PaymentList: { businessId: number; saleId: number };
  PaymentForm: { businessId: number; saleId: number; paymentId?: number };
  AdjustmentList: { businessId: number; name?: string };
  AdjustmentForm: { businessId: number };
  ReturnList: { businessId: number; saleId: number };
  ReturnForm: { businessId: number; saleId: number };
  InvoiceList: { businessId: number; name?: string };
  InvoiceDetail: { businessId: number; invoiceId: number };
  BusinessCatalog: { businessId: number; name?: string };
  /** Member adds (no productId, AddProducts) or edits (EditProducts) a product of one business. */
  BusinessProductForm: { businessId: number; productId?: number };
  AllCustomers: undefined;
  AdminCustomerForm: { customerId: number };
  CustomerList: { businessId: number; name?: string };
  CustomerForm: { businessId: number; customerId?: number };
  BusinessForm: { businessId?: number };
  BusinessTeam: { businessId: number };
  MemberPermissions: { businessId: number; userId: number; name?: string; role: UserRole };
};

export type MemberStackParamList = {
  MemberList: undefined;
  MemberForm: { userId?: number };
  MemberPassword: { userId: number; name?: string };
};

export type ProductStackParamList = {
  ProductList: undefined;
  ProductForm: { productId?: number };
};

export type MainTabParamList = {
  Dashboard: undefined;
  Businesses: NavigatorScreenParams<BusinessStackParamList> | undefined;
  Members: NavigatorScreenParams<MemberStackParamList> | undefined;
  Products: NavigatorScreenParams<ProductStackParamList> | undefined;
  Profile: NavigatorScreenParams<ProfileStackParamList> | undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  SplashError: undefined;
  Auth: NavigatorScreenParams<AuthStackParamList> | undefined;
  Main: NavigatorScreenParams<MainTabParamList> | undefined;
};
