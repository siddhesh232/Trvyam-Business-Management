import { combineReducers } from '@reduxjs/toolkit';
import auth from './authReducer';
import business from './businessReducer';
import dashboard from './dashboardReducer';

export const rootReducer = combineReducers({ auth, business, dashboard });
export type RootState = ReturnType<typeof rootReducer>;
