import React from 'react';
import type { PermissionKey } from '../../types/api';
import { useAppSelector } from '../../store/hooks';
import { selectCan } from '../../store/selectors/businessSelectors';

interface PermissionGateProps {
  businessId: number;
  permission: PermissionKey;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Shows its children only when the signed-in user holds the permission in that business (Admin always does).
 * This is a usability layer: the server independently enforces every permission on every request.
 */
export function PermissionGate({ businessId, permission, children, fallback = null }: PermissionGateProps) {
  const allowed = useAppSelector(selectCan(businessId, permission));
  return <>{allowed ? children : fallback}</>;
}
