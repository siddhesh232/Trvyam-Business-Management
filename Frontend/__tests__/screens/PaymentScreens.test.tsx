import React from 'react';
import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { PaymentFormScreen } from '../../src/screens/Payments/PaymentFormScreen';
import { PaymentListScreen } from '../../src/screens/Payments/PaymentListScreen';
import { businessService } from '../../src/services/businessService';
import { paymentService } from '../../src/services/paymentService';
import { initialBusinessState } from '../../src/store/reducers/businessReducer';
import { initialPaymentState } from '../../src/store/reducers/paymentReducer';
import type { MyPermissions, PaymentHistory, PaymentRecord, PermissionKey } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/paymentService');
jest.mock('../../src/services/businessService');
const payments = paymentService as jest.Mocked<typeof paymentService>;
const businesses = businessService as jest.Mocked<typeof businessService>;

const valid: PaymentRecord = { id: 1, salesOrderId: 11, paymentDate: '2026-11-21', amount: 500, paymentMode: 'Upi', transactionReference: 'UTR123', receivedBy: 2, receivedByName: 'Asha Member', notes: 'First part', status: 'Valid', reversedAt: null, reversedByName: null, reversalReason: null, createdAt: '2026-11-21T10:00:00Z', canEdit: true, canReverse: true };
const reversed: PaymentRecord = { ...valid, id: 2, amount: 100, paymentMode: 'Cash', transactionReference: null, notes: null, status: 'Reversed', reversedAt: '2026-11-22T10:00:00Z', reversedByName: 'Site Admin', reversalReason: 'Entered twice', canEdit: false, canReverse: false };
const history = (over: Partial<PaymentHistory> = {}): PaymentHistory => ({ salesOrderId: 11, finalAmount: 1180, totalReceived: 500, outstanding: 680, paymentStatus: 'PartiallyPaid', payments: [valid, reversed], returnedAmount: 0, netAmount: 1180, refundDue: 0, ...over });

const perms = (...granted: PermissionKey[]): MyPermissions => ({ businessId: 7, role: 'Member', permissions: Object.fromEntries(granted.map(p => [p, true])) as never });
const memberState = (granted: PermissionKey[], h: PaymentHistory | null = null) => ({
  ...stateFor(memberUser),
  business: { ...initialBusinessState, permissionsByBusiness: { 7: perms(...granted) } },
  payment: h ? { ...initialPaymentState, bySale: { '7:11': { history: h, status: 'succeeded' as const, error: null } } } : initialPaymentState,
});
const listProps = (navigate = jest.fn()) => ({ route: { key: 'l', name: 'PaymentList', params: { businessId: 7, saleId: 11 } } as never, navigation: { navigate } as never });
const formProps = (params: object = {}, nav: object = {}) => ({ route: { key: 'f', name: 'PaymentForm', params: { businessId: 7, saleId: 11, ...params } } as never, navigation: nav as never });
const type = (utils: ReturnType<typeof renderWithStore>, id: string, text: string) => fireEvent.changeText(utils.getByTestId(id), text);
const settle = () => act(async () => {});

beforeEach(() => {
  resetMocks(payments, businesses);
  businesses.myPermissions.mockResolvedValue(perms('ViewPayments', 'RecordPayments'));
});

describe('PaymentListScreen', () => {
  it('shows the server figures and each payment, including a reversed one with its reason', async () => {
    payments.history.mockResolvedValue(history());
    const utils = renderWithStore(<PaymentListScreen {...listProps()} />, memberState(['ViewPayments']));
    expect(await utils.findByTestId('payment-1')).toBeTruthy();
    expect(utils.getByTestId('payment-received').props.children).toBe('₹500.00');
    expect(utils.getByTestId('payment-outstanding').props.children).toBe('₹680.00');
    expect(utils.getByText('₹500.00 · UPI')).toBeTruthy();
    expect(utils.getByText('UTR123')).toBeTruthy();
    expect(utils.getByText('Reversed')).toBeTruthy();
    expect(utils.getByTestId('payment-reason-2')).toBeTruthy();
    expect(utils.getByText(/Entered twice/)).toBeTruthy();
  });

  it('uses the amount due after returns, and shows a refund when one is due', async () => {
    payments.history.mockResolvedValue(history({ returnedAmount: 236, netAmount: 944, outstanding: 444, refundDue: 0 }));
    const utils = renderWithStore(<PaymentListScreen {...listProps()} />, memberState(['ViewPayments']));
    await utils.findByTestId('payment-1');
    expect(utils.getByTestId('payment-due').props.children).toBe('₹944.00');
    expect(utils.queryByTestId('payment-refund')).toBeNull();
  });

  it('shows the refund due figure when the server reports one', async () => {
    payments.history.mockResolvedValue(history({ outstanding: 0, refundDue: 120, paymentStatus: 'Paid' }));
    const utils = renderWithStore(<PaymentListScreen {...listProps()} />, memberState(['ViewPayments']));
    expect((await utils.findByTestId('payment-refund')).props.children).toBe('₹120.00');
  });

  it('offers Record payment only with RecordPayments and something outstanding', async () => {
    payments.history.mockResolvedValue(history());
    const navigate = jest.fn();
    const withRecord = renderWithStore(<PaymentListScreen {...listProps(navigate)} />, memberState(['ViewPayments', 'RecordPayments']));
    fireEvent.press(await withRecord.findByTestId('record-payment'));
    expect(navigate).toHaveBeenCalledWith('PaymentForm', { businessId: 7, saleId: 11 });
    withRecord.unmount();

    businesses.myPermissions.mockResolvedValue(perms('ViewPayments'));
    const viewOnly = renderWithStore(<PaymentListScreen {...listProps()} />, memberState(['ViewPayments']));
    await viewOnly.findByTestId('payment-1');
    expect(viewOnly.queryByTestId('record-payment')).toBeNull();
  });

  it('says nothing is outstanding instead of offering a payment on a settled sale', async () => {
    businesses.myPermissions.mockResolvedValue(perms('ViewPayments', 'RecordPayments'));
    payments.history.mockResolvedValue(history({ outstanding: 0, paymentStatus: 'Paid' }));
    const utils = renderWithStore(<PaymentListScreen {...listProps()} />, memberState(['ViewPayments', 'RecordPayments']));
    expect(await utils.findByTestId('payment-nothing-due')).toBeTruthy();
    expect(utils.queryByTestId('record-payment')).toBeNull();
  });

  it('shows Edit and Reverse only where the server allows them, and opens the editor', async () => {
    payments.history.mockResolvedValue(history());
    const navigate = jest.fn();
    const utils = renderWithStore(<PaymentListScreen {...listProps(navigate)} />, memberState(['ViewPayments']));
    await utils.findByTestId('payment-1');
    expect(utils.queryByTestId('payment-edit-2')).toBeNull();
    expect(utils.queryByTestId('payment-reverse-2')).toBeNull();
    fireEvent.press(utils.getByTestId('payment-edit-1'));
    expect(navigate).toHaveBeenCalledWith('PaymentForm', { businessId: 7, saleId: 11, paymentId: 1 });
  });

  it('needs a reason to reverse, sends it trimmed, and closes on success', async () => {
    payments.history.mockResolvedValue(history());
    payments.reverse.mockResolvedValue(history({ totalReceived: 0, outstanding: 1180, paymentStatus: 'Unpaid', payments: [{ ...valid, status: 'Reversed', canEdit: false, canReverse: false, reversalReason: 'Wrong amount', reversedByName: 'Asha Member' }, reversed] }));
    const utils = renderWithStore(<PaymentListScreen {...listProps()} />, memberState(['ViewPayments']));
    fireEvent.press(await utils.findByTestId('payment-reverse-1'));
    fireEvent.press(utils.getByTestId('reason-dialog-confirm'));
    expect(await utils.findByText('Enter a reason')).toBeTruthy();
    expect(payments.reverse).not.toHaveBeenCalled();
    type(utils, 'reason-input', '  Wrong amount  ');
    fireEvent.press(utils.getByTestId('reason-dialog-confirm'));
    await waitFor(() => expect(payments.reverse).toHaveBeenCalledWith(7, 11, 1, { reason: 'Wrong amount' }));
    await waitFor(() => expect(utils.getByTestId('payment-received').props.children).toBe('₹0.00'));
    await waitFor(() => expect(utils.queryByTestId('reason-input')).toBeNull());
  });

  it('keeps the dialog open and shows the server message when the reversal is refused', async () => {
    payments.history.mockResolvedValue(history());
    payments.reverse.mockRejectedValue(new ApiError({ message: 'This payment has already been reversed.', status: 409 }));
    const utils = renderWithStore(<PaymentListScreen {...listProps()} />, memberState(['ViewPayments']));
    fireEvent.press(await utils.findByTestId('payment-reverse-1'));
    type(utils, 'reason-input', 'Mistake');
    fireEvent.press(utils.getByTestId('reason-dialog-confirm'));
    expect(await utils.findByTestId('reason-dialog-error')).toBeTruthy();
    expect(utils.getByText('This payment has already been reversed.')).toBeTruthy();
    expect(utils.getByTestId('reason-input')).toBeTruthy();
  });

  it('cancelling the dialog sends nothing', async () => {
    payments.history.mockResolvedValue(history());
    const utils = renderWithStore(<PaymentListScreen {...listProps()} />, memberState(['ViewPayments']));
    fireEvent.press(await utils.findByTestId('payment-reverse-1'));
    fireEvent.press(utils.getByTestId('reason-dialog-cancel'));
    await waitFor(() => expect(utils.queryByTestId('reason-input')).toBeNull());
    expect(payments.reverse).not.toHaveBeenCalled();
  });

  it('never requests the history without ViewPayments', async () => {
    businesses.myPermissions.mockResolvedValue(perms('RecordPayments'));
    const utils = renderWithStore(<PaymentListScreen {...listProps()} />, memberState(['RecordPayments']));
    expect(await utils.findByText('You do not have access to payments in this business.')).toBeTruthy();
    await settle();
    expect(payments.history).not.toHaveBeenCalled();
  });

  it('works for an Admin even when the server lists no permissions', async () => {
    businesses.myPermissions.mockResolvedValue(perms());
    payments.history.mockResolvedValue(history());
    const utils = renderWithStore(<PaymentListScreen {...listProps()} />, stateFor(adminUser));
    expect(await utils.findByTestId('payment-1')).toBeTruthy();
    expect(utils.getByTestId('record-payment')).toBeTruthy();
  });

  it('shows an error with retry when the history cannot be loaded', async () => {
    payments.history.mockRejectedValueOnce(new ApiError({ message: 'Server down', status: 500 }));
    payments.history.mockResolvedValueOnce(history());
    const utils = renderWithStore(<PaymentListScreen {...listProps()} />, memberState(['ViewPayments']));
    expect(await utils.findByTestId('error-state')).toBeTruthy();
    fireEvent.press(utils.getByText('Try again'));
    expect(await utils.findByTestId('payment-1')).toBeTruthy();
  });

  it('shows the empty state when there are no payments', async () => {
    payments.history.mockResolvedValue(history({ payments: [], totalReceived: 0, outstanding: 1180, paymentStatus: 'Unpaid' }));
    const utils = renderWithStore(<PaymentListScreen {...listProps()} />, memberState(['ViewPayments']));
    expect(await utils.findByText('No payments yet')).toBeTruthy();
  });
});

describe('PaymentFormScreen', () => {
  it('starts from the server\'s outstanding figure and sends what was typed', async () => {
    payments.record.mockResolvedValue(history());
    const goBack = jest.fn();
    const utils = renderWithStore(<PaymentFormScreen {...formProps({}, { goBack })} />, memberState(['ViewPayments', 'RecordPayments'], history()));
    expect((utils.getByTestId('payment-amount').props as { value: string }).value).toBe('680');
    type(utils, 'payment-amount', '300.5');
    type(utils, 'payment-date', '2026-11-22');
    fireEvent.press(utils.getByTestId('payment-mode-Upi'));
    type(utils, 'payment-reference', ' UTR9 ');
    fireEvent.press(utils.getByTestId('payment-save'));
    await waitFor(() => expect(payments.record).toHaveBeenCalledWith(7, 11, { paymentDate: '2026-11-22', amount: 300.5, paymentMode: 'Upi', transactionReference: 'UTR9', notes: null }));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('checks the form first and sends nothing when it is wrong', async () => {
    const utils = renderWithStore(<PaymentFormScreen {...formProps()} />, memberState(['RecordPayments'], history()));
    type(utils, 'payment-amount', '0');
    fireEvent.press(utils.getByTestId('payment-save'));
    expect(await utils.findByTestId('payment-amount-error')).toBeTruthy();
    expect(payments.record).not.toHaveBeenCalled();
  });

  it('shows the server\'s overpayment message (with the maximum) and stays on the form', async () => {
    payments.record.mockRejectedValue(new ApiError({ message: 'Payment (900.00) exceeds the outstanding amount (680.00). Overpayments are not allowed.', status: 422 }));
    const goBack = jest.fn();
    const utils = renderWithStore(<PaymentFormScreen {...formProps({}, { goBack })} />, memberState(['RecordPayments'], history()));
    type(utils, 'payment-amount', '900');
    fireEvent.press(utils.getByTestId('payment-save'));
    expect(await utils.findByText(/exceeds the outstanding amount \(680.00\)/)).toBeTruthy();
    expect(goBack).not.toHaveBeenCalled();
  });

  it('places a server date error under the date field', async () => {
    payments.record.mockRejectedValue(new ApiError({ message: 'Validation failed', status: 422, fieldErrors: { paymentDate: ['Payment date cannot be before the sale date.'] } }));
    const utils = renderWithStore(<PaymentFormScreen {...formProps()} />, memberState(['RecordPayments'], history()));
    fireEvent.press(utils.getByTestId('payment-save'));
    expect(await utils.findByTestId('payment-date-error')).toBeTruthy();
    expect(utils.getByText('Payment date cannot be before the sale date.')).toBeTruthy();
  });

  it('edits a payment: opens with its values and saves an update', async () => {
    payments.update.mockResolvedValue(history());
    const goBack = jest.fn();
    const utils = renderWithStore(<PaymentFormScreen {...formProps({ paymentId: 1 }, { goBack })} />, memberState(['ViewPayments'], history()));
    expect((utils.getByTestId('payment-amount').props as { value: string }).value).toBe('500');
    expect((utils.getByTestId('payment-reference').props as { value: string }).value).toBe('UTR123');
    type(utils, 'payment-amount', '450');
    fireEvent.press(utils.getByTestId('payment-save'));
    await waitFor(() => expect(payments.update).toHaveBeenCalledWith(7, 11, 1, { paymentDate: '2026-11-21', amount: 450, paymentMode: 'Upi', transactionReference: 'UTR123', notes: 'First part' }));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
  });

  it('refuses to edit a payment the server says cannot be changed', async () => {
    const utils = renderWithStore(<PaymentFormScreen {...formProps({ paymentId: 2 })} />, memberState(['ViewPayments'], history()));
    expect(await utils.findByTestId('payment-cannot-change')).toBeTruthy();
    expect(utils.queryByTestId('payment-save')).toBeNull();
  });

  it('says so when the payment is not in the loaded history', async () => {
    const utils = renderWithStore(<PaymentFormScreen {...formProps({ paymentId: 99 })} />, memberState(['ViewPayments'], history()));
    expect(await utils.findByText('This payment could not be found.')).toBeTruthy();
  });
});
