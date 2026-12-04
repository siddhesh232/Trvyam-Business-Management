import { combineReducers } from '@reduxjs/toolkit';
import auth from './authReducer';
import business from './businessReducer';
import customer from './customerReducer';
import dashboard from './dashboardReducer';
import expense from './expenseReducer';
import member from './memberReducer';
import payment from './paymentReducer';
import product from './productReducer';
import sale from './saleReducer';

export const rootReducer = combineReducers({ auth, business, customer, dashboard, expense, member, payment, product, sale });
export type RootState = ReturnType<typeof rootReducer>;
