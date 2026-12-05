import { combineReducers } from '@reduxjs/toolkit';
import adjustment from './adjustmentReducer';
import audit from './auditReducer';
import auth from './authReducer';
import business from './businessReducer';
import customer from './customerReducer';
import dashboard from './dashboardReducer';
import expense from './expenseReducer';
import invoice from './invoiceReducer';
import member from './memberReducer';
import payment from './paymentReducer';
import product from './productReducer';
import returns from './returnReducer';
import sale from './saleReducer';

export const rootReducer = combineReducers({ adjustment, audit, auth, business, customer, dashboard, expense, invoice, member, payment, product, return: returns, sale });
export type RootState = ReturnType<typeof rootReducer>;
