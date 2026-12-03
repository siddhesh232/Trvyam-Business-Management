export const apiEndpoints = {
  auth: {
    login: '/auth/login',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
    forgotPassword: '/auth/admin/forgot-password',
    resetPassword: '/auth/admin/reset-password',
    changePassword: '/auth/change-password',
  },
  me: '/me',
  businesses: '/businesses',
  business: (id: number) => `/businesses/${id}`,
  myPermissions: (id: number) => `/businesses/${id}/my-permissions`,
  dashboard: (id: number) => `/businesses/${id}/dashboard`,
  consolidatedDashboard: '/dashboard/consolidated',
  businessMembers: (id: number) => `/businesses/${id}/members`,
  memberPermissions: (businessId: number, userId: number) => `/businesses/${businessId}/members/${userId}/permissions`,
  users: '/users',
  user: (id: number) => `/users/${id}`,
  userSetPassword: (id: number) => `/users/${id}/set-password`,
  expenses: (businessId: number) => `/businesses/${businessId}/expenses`,
  expense: (businessId: number, id: number) => `/businesses/${businessId}/expenses/${id}`,
  expenseSummary: (businessId: number) => `/businesses/${businessId}/expenses/summary`,
  customers: (businessId: number) => `/businesses/${businessId}/customers`,
  customer: (businessId: number, id: number) => `/businesses/${businessId}/customers/${id}`,
  customerResolve: (businessId: number) => `/businesses/${businessId}/customers/resolve`,
  products: '/products',
  product: (id: number) => `/products/${id}`,
  productBusinesses: (id: number) => `/products/${id}/businesses`,
  businessProducts: (businessId: number) => `/businesses/${businessId}/products`,
} as const;

/** Endpoints that must never trigger the automatic token-refresh retry. */
export const authFreeEndpoints: readonly string[] = [
  apiEndpoints.auth.login,
  apiEndpoints.auth.refresh,
  apiEndpoints.auth.forgotPassword,
  apiEndpoints.auth.resetPassword,
];
