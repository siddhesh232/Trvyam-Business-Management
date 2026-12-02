import { combineReducers } from '@reduxjs/toolkit';
import auth from './authReducer';
import business from './businessReducer';
import dashboard from './dashboardReducer';
import expense from './expenseReducer';

export const rootReducer = combineReducers({ auth, business, dashboard, expense });
export type RootState = ReturnType<typeof rootReducer>;
