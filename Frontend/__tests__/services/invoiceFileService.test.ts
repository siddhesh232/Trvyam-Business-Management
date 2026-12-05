import ReactNativeBlobUtil from 'react-native-blob-util';
import Share from 'react-native-share';
import { invoiceFileName, invoiceFileService, PdfShareError } from '../../src/services/invoiceFileService';
import { apiClient } from '../../src/utils/apiClient';

jest.mock('../../src/utils/apiClient', () => ({ apiClient: { get: jest.fn() } }));
const get = apiClient.get as jest.Mock;
const writeFile = jest.spyOn(ReactNativeBlobUtil.fs, 'writeFile');
const open = jest.spyOn(Share, 'open');

declare const Buffer: { from(data: Uint8Array): { toString(encoding: string): string } };
const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]); // "%PDF-"

beforeEach(() => {
  get.mockReset();
  writeFile.mockReset().mockResolvedValue(0);
  open.mockReset().mockResolvedValue({ success: true, message: '' } as never);
});

describe('invoiceFileName', () => {
  it('makes a safe pdf file name from the invoice number', () => {
    expect(invoiceFileName('INV/26-27/0003')).toBe('INV_26-27_0003.pdf');
    expect(invoiceFileName('  ../x y  ')).toBe('.._x_y.pdf');
    expect(invoiceFileName('///')).toBe('invoice.pdf');
  });
});

describe('invoiceFileService', () => {
  it('requests the PDF as bytes from the invoice endpoint and saves it in the cache as base64', async () => {
    get.mockResolvedValue({ data: pdfBytes.buffer });
    const path = await invoiceFileService.download(7, 3, 'INV/26-27/0003');
    expect(get).toHaveBeenCalledWith('/businesses/7/invoices/3/pdf', expect.objectContaining({ responseType: 'arraybuffer' }));
    expect(path).toBe('/cache/INV_26-27_0003.pdf');
    expect(writeFile).toHaveBeenCalledWith('/cache/INV_26-27_0003.pdf', Buffer.from(pdfBytes).toString('base64'), 'base64');
  });

  it('reports a failed request as a download error and writes nothing', async () => {
    get.mockRejectedValue(new Error('offline'));
    await expect(invoiceFileService.download(7, 3, 'INV/1')).rejects.toMatchObject({ name: 'PdfShareError', stage: 'download' });
    expect(writeFile).not.toHaveBeenCalled();
  });

  it('reports a failed write as a download error', async () => {
    get.mockResolvedValue({ data: pdfBytes.buffer });
    writeFile.mockRejectedValue(new Error('disk full'));
    await expect(invoiceFileService.download(7, 3, 'INV/1')).rejects.toBeInstanceOf(PdfShareError);
  });

  it('opens the share sheet for the saved file without failing when the person cancels', async () => {
    await invoiceFileService.share('/cache/INV_1.pdf', 'INV/1');
    expect(open).toHaveBeenCalledWith(expect.objectContaining({ url: 'file:///cache/INV_1.pdf', type: 'application/pdf', failOnCancel: false }));
  });

  it('reports a share sheet failure as a share error', async () => {
    open.mockRejectedValue(new Error('no app'));
    await expect(invoiceFileService.share('/cache/INV_1.pdf', 'INV/1')).rejects.toMatchObject({ stage: 'share' });
  });
});
