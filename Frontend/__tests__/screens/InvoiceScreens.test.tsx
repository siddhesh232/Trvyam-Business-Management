import React from 'react';
import { act, fireEvent, waitFor, within } from '@testing-library/react-native';
import { BusinessModulesCard } from '../../src/components/feature-specific/BusinessModulesCard';
import { InvoiceDetailScreen } from '../../src/screens/Invoices/InvoiceDetailScreen';
import { InvoiceListScreen } from '../../src/screens/Invoices/InvoiceListScreen';
import { SaleDetailScreen } from '../../src/screens/Sales/SaleDetailScreen';
import { businessService } from '../../src/services/businessService';
import { rangeForPreset } from '../../src/utils/dateUtils';
import { invoiceFileService, PdfShareError } from '../../src/services/invoiceFileService';
import { invoiceService } from '../../src/services/invoiceService';
import { salesService } from '../../src/services/salesService';
import { initialBusinessState } from '../../src/store/reducers/businessReducer';
import type { Invoice, InvoiceListItem, MyPermissions, PermissionKey, SalesOrder } from '../../src/types/api';
import { ApiError } from '../../src/utils/apiClient';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const { useEffect } = jest.requireActual('react');
  return { ...actual, useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('../../src/services/invoiceService');
jest.mock('../../src/services/invoiceFileService', () => {
  const actual = jest.requireActual('../../src/services/invoiceFileService');
  return { ...actual, invoiceFileService: { download: jest.fn(), share: jest.fn() } };
});
jest.mock('../../src/services/salesService');
jest.mock('../../src/services/businessService');
const invoices = invoiceService as jest.Mocked<typeof invoiceService>;
const files = invoiceFileService as jest.Mocked<typeof invoiceFileService>;
const sales = salesService as jest.Mocked<typeof salesService>;
const businesses = businessService as jest.Mocked<typeof businessService>;

const row: InvoiceListItem = { id: 3, invoiceNumber: 'INV/26-27/0003', invoiceDate: '2026-12-01', docType: 'TaxInvoice', status: 'Issued', salesOrderId: 11, customerName: 'Ravi Kumar', grandTotal: 1180 };
const party = { gstin: null, address: null, stateCode: '27', mobile: null };
const invoice: Invoice = {
  id: 3, businessId: 7, docType: 'TaxInvoice', invoiceNumber: 'INV/26-27/0003', invoiceDate: '2026-12-01', financialYear: '2026-27', status: 'Issued', isInterState: false, taxableAmount: 1000, cgst: 90, sgst: 90, igst: 0, grandTotal: 1180,
  salesOrderId: 11, originalInvoiceId: null, cancelReason: null, issuedAt: '2026-12-01T10:00:00Z', issuedByName: 'Site Admin',
  snapshot: {
    docTitle: 'TAX INVOICE', invoiceNumber: 'INV/26-27/0003', invoiceDate: '2026-12-01', seller: { ...party, name: 'Shree Traders', gstin: '27ABCDE1234F1Z0', address: '12 Market Road, Pune' }, buyer: { ...party, name: 'Ravi Kumar', gstin: '27AAAAA0000A1Z5' },
    placeOfSupplyState: '27', isInterState: false,
    lines: [{ no: 1, description: 'Steel Rod', hsn: '7214', quantity: 2.5, unit: 'kg', unitPrice: 440, discount: 100, taxable: 1000, gstRate: 18, cgst: 90, sgst: 90, igst: 0, total: 1180 }],
    subtotal: 1100, totalDiscount: 100, taxable: 1000, cgst: 90, sgst: 90, igst: 0, grandTotal: 1180, salesOrderId: 11, orderDate: '2026-11-20', originalInvoiceNumber: null,
  },
};
const order = {
  id: 11, businessId: 7, orderDate: '2026-11-20', customer: { id: 5, name: 'Ravi Kumar', mobile: '9876543210', gstin: null }, subtotal: 1100, discountAmount: 100, taxableAmount: 1000, gstAmount: 180, finalAmount: 1180, placeOfSupplyState: '27',
  totalReceived: 0, outstanding: 1180, paymentStatus: 'Unpaid', invoiceId: null, createdBy: 2, createdByName: 'Asha', createdAt: '2026-11-20T10:00:00Z', items: [], canEdit: true, canDelete: true, returnedAmount: 0, netAmount: 1180, refundDue: 0,
} as SalesOrder;

const perms = (...granted: PermissionKey[]): MyPermissions => ({ businessId: 7, role: 'Member', permissions: Object.fromEntries(granted.map(p => [p, true])) as never });
const memberState = (...granted: PermissionKey[]) => ({ ...stateFor(memberUser), business: { ...initialBusinessState, permissionsByBusiness: { 7: perms(...granted) } } });
const listProps = (navigate = jest.fn()) => ({ route: { key: 'l', name: 'InvoiceList', params: { businessId: 7 } } as never, navigation: { navigate } as never });
const detailProps = (navigate = jest.fn()) => ({ route: { key: 'd', name: 'InvoiceDetail', params: { businessId: 7, invoiceId: 3 } } as never, navigation: { navigate } as never });
const saleProps = (navigate = jest.fn()) => ({ route: { key: 's', name: 'SaleDetail', params: { businessId: 7, saleId: 11 } } as never, navigation: { navigate, goBack: jest.fn() } as never });
const settle = () => act(async () => {});

beforeEach(() => {
  resetMocks(invoices, sales, businesses);
  files.download.mockReset();
  files.share.mockReset();
  businesses.myPermissions.mockResolvedValue(perms('ViewInvoices'));
});

describe('InvoiceListScreen', () => {
  it('shows number, customer, server amount and status, and opens an invoice', async () => {
    invoices.list.mockResolvedValue({ items: [row, { ...row, id: 4, invoiceNumber: 'INV/26-27/0004', status: 'Cancelled' }], total: 2, page: 1, pageSize: 20 });
    const navigate = jest.fn();
    const utils = renderWithStore(<InvoiceListScreen {...listProps(navigate)} />, memberState('ViewInvoices'));
    expect(await utils.findByTestId('invoice-3')).toBeTruthy();
    expect(within(utils.getByTestId('invoice-3')).getByText('INV/26-27/0003')).toBeTruthy();
    expect(within(utils.getByTestId('invoice-3')).getByText('Ravi Kumar · 1 Dec 2026')).toBeTruthy();
    expect(within(utils.getByTestId('invoice-3')).getByText('₹1,180.00')).toBeTruthy();
    expect(within(utils.getByTestId('invoice-4')).getByText('Cancelled')).toBeTruthy();
    fireEvent.press(utils.getByTestId('invoice-3'));
    expect(navigate).toHaveBeenCalledWith('InvoiceDetail', { businessId: 7, invoiceId: 3 });
  });

  it('asks the server for the chosen status', async () => {
    invoices.list.mockResolvedValue({ items: [row], total: 1, page: 1, pageSize: 20 });
    const utils = renderWithStore(<InvoiceListScreen {...listProps()} />, memberState('ViewInvoices'));
    await utils.findByTestId('invoice-3');
    fireEvent.press(utils.getByTestId('invoice-filter-Cancelled'));
    await waitFor(() => expect(invoices.list).toHaveBeenLastCalledWith(7, expect.objectContaining({ status: 'Cancelled', page: 1 })));
  });

  it('asks the server for the chosen date window, and sends no dates for All time', async () => {
    invoices.list.mockResolvedValue({ items: [row], total: 1, page: 1, pageSize: 20 });
    const utils = renderWithStore(<InvoiceListScreen {...listProps()} />, memberState('ViewInvoices'));
    await utils.findByTestId('invoice-3');
    expect(invoices.list).toHaveBeenLastCalledWith(7, expect.not.objectContaining({ from: expect.anything() }));
    fireEvent.press(utils.getByTestId('invoice-range-month'));
    await waitFor(() => expect(invoices.list).toHaveBeenLastCalledWith(7, expect.objectContaining({ ...rangeForPreset('month'), page: 1 })));
    fireEvent.press(utils.getByTestId('invoice-range-last30'));
    await waitFor(() => expect(invoices.list).toHaveBeenLastCalledWith(7, expect.objectContaining({ ...rangeForPreset('last30'), page: 1 })));
    fireEvent.press(utils.getByTestId('invoice-range-all'));
    await waitFor(() => expect(invoices.list).toHaveBeenLastCalledWith(7, expect.not.objectContaining({ from: expect.anything() })));
  });

  it('makes no request without ViewInvoices', async () => {
    businesses.myPermissions.mockResolvedValue(perms());
    const utils = renderWithStore(<InvoiceListScreen {...listProps()} />, memberState());
    await settle();
    expect(utils.getByText('You do not have access to invoices in this business.')).toBeTruthy();
    expect(invoices.list).not.toHaveBeenCalled();
  });

  it('shows an empty state and an error with retry', async () => {
    invoices.list.mockResolvedValueOnce({ items: [], total: 0, page: 1, pageSize: 20 });
    const empty = renderWithStore(<InvoiceListScreen {...listProps()} />, memberState('ViewInvoices'));
    expect(await empty.findByText('No invoices yet')).toBeTruthy();
    empty.unmount();
    invoices.list.mockRejectedValueOnce(new ApiError({ message: 'Server down', status: 500 }));
    const failed = renderWithStore(<InvoiceListScreen {...listProps()} />, memberState('ViewInvoices'));
    expect(await failed.findByText('Server down')).toBeTruthy();
  });
});

describe('InvoiceDetailScreen', () => {
  describe('PDF', () => {
    it('downloads the PDF for a viewer and opens the share sheet with the saved file', async () => {
      invoices.get.mockResolvedValue(invoice);
      files.download.mockResolvedValue('/cache/INV_26-27_0003.pdf');
      files.share.mockResolvedValue(undefined);
      const utils = renderWithStore(<InvoiceDetailScreen {...detailProps()} />, memberState('ViewInvoices'));
      fireEvent.press(await utils.findByTestId('invoice-share-pdf'));
      await waitFor(() => expect(files.share).toHaveBeenCalledWith('/cache/INV_26-27_0003.pdf', 'INV/26-27/0003'));
      expect(files.download).toHaveBeenCalledWith(7, 3, 'INV/26-27/0003');
      expect(utils.queryByTestId('invoice-share-error')).toBeNull();
    });

    it('shows a message and no share sheet when the download fails, and allows a retry', async () => {
      invoices.get.mockResolvedValue(invoice);
      files.download.mockRejectedValueOnce(new PdfShareError('download', 'offline'));
      const utils = renderWithStore(<InvoiceDetailScreen {...detailProps()} />, memberState('ViewInvoices'));
      fireEvent.press(await utils.findByTestId('invoice-share-pdf'));
      expect(await utils.findByTestId('invoice-share-error')).toBeTruthy();
      expect(utils.getByText(/could not be prepared/)).toBeTruthy();
      expect(files.share).not.toHaveBeenCalled();
      files.download.mockResolvedValue('/cache/a.pdf');
      files.share.mockResolvedValue(undefined);
      fireEvent.press(utils.getByTestId('invoice-share-pdf'));
      await waitFor(() => expect(files.share).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(utils.queryByTestId('invoice-share-error')).toBeNull());
    });

    it('says the file was saved but could not be shared when the share sheet fails', async () => {
      invoices.get.mockResolvedValue(invoice);
      files.download.mockResolvedValue('/cache/a.pdf');
      files.share.mockRejectedValue(new PdfShareError('share', 'no app'));
      const utils = renderWithStore(<InvoiceDetailScreen {...detailProps()} />, memberState('ViewInvoices'));
      fireEvent.press(await utils.findByTestId('invoice-share-pdf'));
      expect(await utils.findByText(/could not be shared on this device/)).toBeTruthy();
    });

    it('does not offer the PDF without ViewInvoices', async () => {
      businesses.myPermissions.mockResolvedValue(perms());
      const utils = renderWithStore(<InvoiceDetailScreen {...detailProps()} />, memberState());
      await settle();
      expect(utils.queryByTestId('invoice-share-pdf')).toBeNull();
      expect(files.download).not.toHaveBeenCalled();
    });
  });

  it('shows the frozen snapshot with the server figures and CGST + SGST for a same-state sale', async () => {
    invoices.get.mockResolvedValue(invoice);
    const utils = renderWithStore(<InvoiceDetailScreen {...detailProps()} />, memberState('ViewInvoices'));
    expect((await utils.findByTestId('invoice-number')).props.children).toBe('INV/26-27/0003');
    expect(utils.getByText('Shree Traders')).toBeTruthy();
    expect(utils.getByText('GSTIN: 27ABCDE1234F1Z0')).toBeTruthy();
    expect(within(utils.getByTestId('invoice-line-1')).getByText('₹1,180.00')).toBeTruthy();
    expect(utils.getByTestId('invoice-cgst').props.children).toBe('₹90.00');
    expect(utils.getByTestId('invoice-sgst').props.children).toBe('₹90.00');
    expect(utils.queryByTestId('invoice-igst')).toBeNull();
    expect(utils.getByTestId('invoice-total').props.children).toBe('₹1,180.00');
  });

  it('shows IGST instead for an inter-state invoice', async () => {
    invoices.get.mockResolvedValue({ ...invoice, isInterState: true, cgst: 0, sgst: 0, igst: 180 });
    const utils = renderWithStore(<InvoiceDetailScreen {...detailProps()} />, memberState('ViewInvoices'));
    expect((await utils.findByTestId('invoice-igst')).props.children).toBe('₹180.00');
    expect(utils.queryByTestId('invoice-cgst')).toBeNull();
  });

  it('shows who cancelled and why, with no cancel action left', async () => {
    invoices.get.mockResolvedValue({ ...invoice, status: 'Cancelled', cancelReason: 'Wrong GSTIN' });
    const utils = renderWithStore(<InvoiceDetailScreen {...detailProps()} />, stateFor(adminUser));
    expect(await utils.findByTestId('invoice-cancel-reason')).toBeTruthy();
    expect(utils.getByText(/Wrong GSTIN/)).toBeTruthy();
    expect(utils.queryByTestId('invoice-cancel')).toBeNull();
  });

  it('offers cancel to the Admin only', async () => {
    invoices.get.mockResolvedValue(invoice);
    const member = renderWithStore(<InvoiceDetailScreen {...detailProps()} />, memberState('ViewInvoices'));
    await member.findByTestId('invoice-number');
    expect(member.queryByTestId('invoice-cancel')).toBeNull();
    member.unmount();
    businesses.myPermissions.mockResolvedValue(perms());
    const admin = renderWithStore(<InvoiceDetailScreen {...detailProps()} />, stateFor(adminUser));
    expect(await admin.findByTestId('invoice-cancel')).toBeTruthy();
  });

  it('requires a reason, then cancels and shows the server status', async () => {
    invoices.get.mockResolvedValue(invoice);
    invoices.cancel.mockResolvedValue({ ...invoice, status: 'Cancelled', cancelReason: 'Wrong GSTIN' });
    const utils = renderWithStore(<InvoiceDetailScreen {...detailProps()} />, stateFor(adminUser));
    fireEvent.press(await utils.findByTestId('invoice-cancel'));
    fireEvent.press(utils.getByTestId('reason-dialog-confirm'));
    expect(utils.getByText('Enter a reason')).toBeTruthy();
    expect(invoices.cancel).not.toHaveBeenCalled();
    fireEvent.changeText(utils.getByTestId('reason-input'), '  Wrong GSTIN  ');
    fireEvent.press(utils.getByTestId('reason-dialog-confirm'));
    await waitFor(() => expect(invoices.cancel).toHaveBeenCalledWith(7, 3, { reason: 'Wrong GSTIN' }));
    expect(await utils.findByTestId('invoice-cancel-reason')).toBeTruthy();
    expect(utils.queryByTestId('invoice-cancel')).toBeNull();
  });

  it("shows the server's refusal inside the dialog", async () => {
    invoices.get.mockResolvedValue(invoice);
    invoices.cancel.mockRejectedValue(new ApiError({ message: 'Credit notes have been issued against this invoice, so it cannot be cancelled.', status: 409 }));
    const utils = renderWithStore(<InvoiceDetailScreen {...detailProps()} />, stateFor(adminUser));
    fireEvent.press(await utils.findByTestId('invoice-cancel'));
    fireEvent.changeText(utils.getByTestId('reason-input'), 'Mistake');
    fireEvent.press(utils.getByTestId('reason-dialog-confirm'));
    expect(await utils.findByTestId('reason-dialog-error')).toBeTruthy();
    expect(await utils.findByText(/Credit notes have been issued/)).toBeTruthy();
  });

  it('shows not found, and a lock screen without ViewInvoices', async () => {
    invoices.get.mockRejectedValue(new ApiError({ message: 'Invoice not found.', status: 404 }));
    const missing = renderWithStore(<InvoiceDetailScreen {...detailProps()} />, memberState('ViewInvoices'));
    expect(await missing.findByText('This invoice could not be found.')).toBeTruthy();
    missing.unmount();
    businesses.myPermissions.mockResolvedValue(perms());
    resetMocks(invoices);
    const locked = renderWithStore(<InvoiceDetailScreen {...detailProps()} />, memberState());
    await settle();
    expect(locked.getByText('You do not have access to invoices in this business.')).toBeTruthy();
    expect(invoices.get).not.toHaveBeenCalled();
  });

  it('opens the sale it was issued for', async () => {
    invoices.get.mockResolvedValue(invoice);
    const navigate = jest.fn();
    const utils = renderWithStore(<InvoiceDetailScreen {...detailProps(navigate)} />, memberState('ViewInvoices'));
    fireEvent.press(await utils.findByTestId('invoice-open-sale'));
    expect(navigate).toHaveBeenCalledWith('SaleDetail', { businessId: 7, saleId: 11 });
  });
});

describe('SaleDetailScreen invoice actions', () => {
  beforeEach(() => businesses.myPermissions.mockResolvedValue(perms('ViewSales', 'GenerateInvoices', 'ViewInvoices')));

  it('issues the invoice after confirmation, then opens it', async () => {
    sales.get.mockResolvedValue(order);
    invoices.issue.mockResolvedValue(invoice);
    const navigate = jest.fn();
    const utils = renderWithStore(<SaleDetailScreen {...saleProps(navigate)} />, memberState('ViewSales', 'GenerateInvoices', 'ViewInvoices'));
    fireEvent.press(await utils.findByTestId('sale-issue-invoice'));
    expect(invoices.issue).not.toHaveBeenCalled();
    fireEvent.press(utils.getByTestId('confirm-dialog-confirm'));
    await waitFor(() => expect(invoices.issue).toHaveBeenCalledWith(7, 11));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('InvoiceDetail', { businessId: 7, invoiceId: 3 }));
  });

  it('shows View invoice instead of Issue once the sale has one, and hides both without permission', async () => {
    sales.get.mockResolvedValue({ ...order, invoiceId: 3, canEdit: false, canDelete: false });
    const navigate = jest.fn();
    const utils = renderWithStore(<SaleDetailScreen {...saleProps(navigate)} />, memberState('ViewSales', 'GenerateInvoices', 'ViewInvoices'));
    fireEvent.press(await utils.findByTestId('sale-view-invoice'));
    expect(navigate).toHaveBeenCalledWith('InvoiceDetail', { businessId: 7, invoiceId: 3 });
    expect(utils.queryByTestId('sale-issue-invoice')).toBeNull();
    utils.unmount();

    businesses.myPermissions.mockResolvedValue(perms('ViewSales'));
    sales.get.mockResolvedValue(order);
    const plain = renderWithStore(<SaleDetailScreen {...saleProps()} />, memberState('ViewSales'));
    await plain.findByTestId('sale-summary');
    expect(plain.queryByTestId('sale-issue-invoice')).toBeNull();
    expect(plain.queryByTestId('sale-view-invoice')).toBeNull();
  });

  it("shows the server's refusal when issuing fails", async () => {
    sales.get.mockResolvedValue(order);
    invoices.issue.mockRejectedValue(new ApiError({ message: 'The business needs a GSTIN, an address and a state before GST invoices can be issued. Update the business details first.', status: 400 }));
    const utils = renderWithStore(<SaleDetailScreen {...saleProps()} />, memberState('ViewSales', 'GenerateInvoices'));
    fireEvent.press(await utils.findByTestId('sale-issue-invoice'));
    fireEvent.press(utils.getByTestId('confirm-dialog-confirm'));
    expect(await utils.findByTestId('sale-action-error')).toBeTruthy();
    expect(await utils.findByText(/needs a GSTIN/)).toBeTruthy();
  });
});

describe('BusinessModulesCard invoices row', () => {
  it('appears only with ViewInvoices and a handler', () => {
    const open = jest.fn();
    const withPerm = renderWithStore(<BusinessModulesCard businessId={7} onOpenExpenses={jest.fn()} onOpenInvoices={open} />, memberState('ViewInvoices'));
    fireEvent.press(withPerm.getByTestId('open-invoices'));
    expect(open).toHaveBeenCalled();
    withPerm.unmount();
    const without = renderWithStore(<BusinessModulesCard businessId={7} onOpenExpenses={jest.fn()} onOpenInvoices={open} />, memberState('ViewSales'));
    expect(without.queryByTestId('open-invoices')).toBeNull();
  });
});
