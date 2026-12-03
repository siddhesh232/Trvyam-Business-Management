import { combineReducers } from '@reduxjs/toolkit';
import auth from './authReducer';
import business from './businessReducer';
import customer from './customerReducer';
import dashboard from './dashboardReducer';
import expense from './expenseReducer';
import member from './memberReducer';
import product from './productReducer';

export const rootReducer = combineReducers({ auth, business, customer, dashboard, expense, member, product });
export type RootState = ReturnType<typeof rootReducer>;
