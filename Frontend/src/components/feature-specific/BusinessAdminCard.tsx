import React from 'react';
import { strings } from '../../constants/strings';
import { ModuleTileGrid, ModuleTileItem } from '../cards/ModuleTile';
import { RequireAdmin } from './RequireAdmin';

interface BusinessAdminCardProps {
  onEdit: () => void;
  onTeam: () => void;
  onAdjustments?: () => void;
}

/** Admin-only entry points for managing one business, as a grid of cards. */
export function BusinessAdminCard({ onEdit, onTeam, onAdjustments }: BusinessAdminCardProps) {
  const items: ModuleTileItem[] = [
    { key: 'edit', title: strings.businessAdmin.editDetails, hint: strings.businessAdmin.editDetailsHint, icon: 'edit', onPress: onEdit, testID: 'edit-business' },
    { key: 'team', title: strings.businessAdmin.manageTeam, hint: strings.businessAdmin.manageTeamHint, icon: 'users', onPress: onTeam, testID: 'manage-team' },
  ];
  if (onAdjustments) {
    items.push({ key: 'adjustments', title: strings.adjustments.title, hint: strings.adjustments.hint, icon: 'scale', onPress: onAdjustments, testID: 'manage-adjustments' });
  }
  return (
    <RequireAdmin>
      <ModuleTileGrid items={items} testID="business-admin" />
    </RequireAdmin>
  );
}
