import React from 'react';
import { fireEvent, waitFor, within } from '@testing-library/react-native';
import { BusinessAdminCard } from '../../src/components/feature-specific/BusinessAdminCard';
import { AdjustmentFormScreen } from '../../src/screens/Adjustments/AdjustmentFormScreen';
import { AdjustmentListScreen } from '../../src/screens/Adjustments/AdjustmentListScreen';
import { adjustmentService } from '../../src/services/adjustmentService';
import type { Adjustment } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const { useEffect } = jest.requireActual('react');
  return { ...actual, useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('../../src/services/adjustmentService');
const service = adjustmentService as jest.Mocked<typeof adjustmentService>;

const income: Adjustment = { id: 1, businessId: 7, adjustmentDate: '2026-12-02', type: 'OtherIncome', direction: 'IncreasesProfit', amount: 500, signedAmount: 500, description: 'Scrap sale', createdByName: 'Site Admin', createdAt: '2026-12-02T10:00:00Z' };
const loss: Adjustment = { ...income, id: 2, type: 'Loss', direction: 'DecreasesProfit', amount: 120, signedAmount: -120, description: 'Damaged stock' };
const listProps = (navigate = jest.fn()) => ({ route: { key: 'l', name: 'AdjustmentList', params: { businessId: 7 } } as never, navigation: { navigate } as never });
const formProps = (nav: object = {}) => ({ route: { key: 'f', name: 'AdjustmentForm', params: { businessId: 7 } } as never, navigation: nav as never });
const type = (u: ReturnType<typeof renderWithStore>, id: string, text: string) => fireEvent.changeText(u.getByTestId(id), text);

beforeEach(() => resetMocks(service));

describe('AdjustmentListScreen', () => {
  it('shows the server signed amounts, with a minus for a loss', async () => {
    service.list.mockResolvedValue({ items: [income, loss], total: 2, page: 1, pageSize: 20 });
    const utils = renderWithStore(<AdjustmentListScreen {...listProps()} />, stateFor(adminUser));
    expect(await utils.findByTestId('adjustment-1')).toBeTruthy();
    expect(within(utils.getByTestId('adjustment-1')).getByText('Scrap sale')).toBeTruthy();
    expect(utils.getByTestId('adjustment-amount-1').props.children.join('')).toBe('+ ₹500.00');
    expect(utils.getByTestId('adjustment-amount-2').props.children.join('')).toBe('− ₹120.00');
    expect(utils.getByText(/Loss · 2 Dec 2026 · Decreases profit/)).toBeTruthy();
  });

  it('is Admin only and makes no request for a member', async () => {
    const utils = renderWithStore(<AdjustmentListScreen {...listProps()} />, stateFor(memberUser));
    expect(utils.getByText('Only the Admin can manage adjustments.')).toBeTruthy();
    expect(service.list).not.toHaveBeenCalled();
  });

  it('opens the add form, and shows an empty state and an error with retry', async () => {
    service.list.mockResolvedValueOnce({ items: [], total: 0, page: 1, pageSize: 20 });
    const navigate = jest.fn();
    const empty = renderWithStore(<AdjustmentListScreen {...listProps(navigate)} />, stateFor(adminUser));
    expect(await empty.findByText('No adjustments yet')).toBeTruthy();
    fireEvent.press(empty.getByTestId('add-adjustment'));
    expect(navigate).toHaveBeenCalledWith('AdjustmentForm', { businessId: 7 });
    empty.unmount();
    service.list.mockRejectedValueOnce(new ApiError({ message: 'Server down', status: 500 }));
    const failed = renderWithStore(<AdjustmentListScreen {...listProps()} />, stateFor(adminUser));
    expect(await failed.findByText('Server down')).toBeTruthy();
  });

  it('deletes only after confirmation and removes the row', async () => {
    service.list.mockResolvedValue({ items: [income, loss], total: 2, page: 1, pageSize: 20 });
    service.remove.mockResolvedValue(undefined);
    const utils = renderWithStore(<AdjustmentListScreen {...listProps()} />, stateFor(adminUser));
    fireEvent.press(await utils.findByTestId('adjustment-delete-1'));
    expect(service.remove).not.toHaveBeenCalled();
    fireEvent.press(utils.getByTestId('confirm-dialog-confirm'));
    await waitFor(() => expect(service.remove).toHaveBeenCalledWith(7, 1));
    await waitFor(() => expect(utils.queryByTestId('adjustment-1')).toBeNull());
    expect(utils.getByTestId('adjustment-2')).toBeTruthy();
  });

  it('keeps the row and shows the refusal when a delete fails', async () => {
    service.list.mockResolvedValue({ items: [income], total: 1, page: 1, pageSize: 20 });
    service.remove.mockRejectedValue(new ApiError({ message: 'Adjustment not found.', status: 404 }));
    const utils = renderWithStore(<AdjustmentListScreen {...listProps()} />, stateFor(adminUser));
    fireEvent.press(await utils.findByTestId('adjustment-delete-1'));
    fireEvent.press(utils.getByTestId('confirm-dialog-confirm'));
    expect(await utils.findByText('Adjustment not found.')).toBeTruthy();
    expect(utils.getByTestId('adjustment-1')).toBeTruthy();
  });
});

describe('AdjustmentFormScreen', () => {
  it('is Admin only', () => {
    const utils = renderWithStore(<AdjustmentFormScreen {...formProps()} />, stateFor(memberUser));
    expect(utils.getByText('Only the Admin can manage adjustments.')).toBeTruthy();
  });

  it('validates before sending anything', () => {
    const utils = renderWithStore(<AdjustmentFormScreen {...formProps()} />, stateFor(adminUser));
    fireEvent.press(utils.getByTestId('adjustment-save'));
    expect(utils.getByText('Enter an amount above 0 (up to 2 decimals)')).toBeTruthy();
    expect(utils.getByText('Enter a description')).toBeTruthy();
    expect(service.create).not.toHaveBeenCalled();
  });

  it('sends a loss as decreasing profit even if increases was chosen first, then goes back', async () => {
    service.create.mockResolvedValue(loss);
    const goBack = jest.fn();
    const utils = renderWithStore(<AdjustmentFormScreen {...formProps({ goBack })} />, stateFor(adminUser));
    fireEvent.press(utils.getByTestId('adjustment-type-Loss'));
    expect(utils.getByTestId('adjustment-direction-fixed')).toBeTruthy();
    fireEvent.press(utils.getByTestId('adjustment-direction-IncreasesProfit'));
    type(utils, 'adjustment-amount', '120');
    type(utils, 'adjustment-date', '2026-12-02');
    type(utils, 'adjustment-description', '  Damaged stock ');
    fireEvent.press(utils.getByTestId('adjustment-save'));
    await waitFor(() => expect(service.create).toHaveBeenCalledWith(7, { adjustmentDate: '2026-12-02', type: 'Loss', direction: 'DecreasesProfit', amount: 120, description: 'Damaged stock' }));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('lets an Adjustment go either way', async () => {
    service.create.mockResolvedValue(loss);
    const utils = renderWithStore(<AdjustmentFormScreen {...formProps({ goBack: jest.fn() })} />, stateFor(adminUser));
    fireEvent.press(utils.getByTestId('adjustment-type-Adjustment'));
    expect(utils.queryByTestId('adjustment-direction-fixed')).toBeNull();
    fireEvent.press(utils.getByTestId('adjustment-direction-DecreasesProfit'));
    type(utils, 'adjustment-amount', '10');
    type(utils, 'adjustment-date', '2026-12-02');
    type(utils, 'adjustment-description', 'Round off');
    fireEvent.press(utils.getByTestId('adjustment-save'));
    await waitFor(() => expect(service.create).toHaveBeenCalledWith(7, expect.objectContaining({ type: 'Adjustment', direction: 'DecreasesProfit' })));
  });

  it("shows the server's refusal and stays on the form", async () => {
    service.create.mockRejectedValue(new ApiError({ message: 'Something odd', status: 409 }));
    const goBack = jest.fn();
    const utils = renderWithStore(<AdjustmentFormScreen {...formProps({ goBack })} />, stateFor(adminUser));
    type(utils, 'adjustment-amount', '10');
    type(utils, 'adjustment-description', 'x');
    fireEvent.press(utils.getByTestId('adjustment-save'));
    expect(await utils.findByText('Something odd')).toBeTruthy();
    expect(goBack).not.toHaveBeenCalled();
  });

  it('puts a server field error under the field', async () => {
    service.create.mockRejectedValue(new ApiError({ message: 'Validation failed', status: 400, fieldErrors: { adjustmentDate: ['The date cannot be in the future.'] } }));
    const utils = renderWithStore(<AdjustmentFormScreen {...formProps()} />, stateFor(adminUser));
    type(utils, 'adjustment-amount', '10');
    type(utils, 'adjustment-description', 'x');
    fireEvent.press(utils.getByTestId('adjustment-save'));
    expect(await utils.findByText('The date cannot be in the future.')).toBeTruthy();
  });
});

describe('BusinessAdminCard adjustments row', () => {
  it('shows for the Admin when a handler is given, never for a member', () => {
    const open = jest.fn();
    const admin = renderWithStore(<BusinessAdminCard onEdit={jest.fn()} onTeam={jest.fn()} onAdjustments={open} />, stateFor(adminUser));
    fireEvent.press(admin.getByTestId('manage-adjustments'));
    expect(open).toHaveBeenCalled();
    admin.unmount();
    const member = renderWithStore(<BusinessAdminCard onEdit={jest.fn()} onTeam={jest.fn()} onAdjustments={open} />, stateFor(memberUser));
    expect(member.queryByTestId('manage-adjustments')).toBeNull();
  });
});
