import React from 'react';
import { useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';

/** Renders children for the Admin only (role-based gating for navigation entries and actions). */
export function RequireAdmin({ children, fallback = null }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const isAdmin = useAppSelector(selectIsAdmin);
  return <>{isAdmin ? children : fallback}</>;
}
