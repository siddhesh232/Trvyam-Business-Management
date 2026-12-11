import { Linking } from 'react-native';
import { buildReminderMessage, openWhatsAppChat, whatsAppNumber } from '../../src/utils/whatsapp';

describe('whatsapp helpers', () => {
  it('adds the India country code to 10-digit mobiles and keeps numbers that already have one', () => {
    expect(whatsAppNumber('98765 43210')).toBe('919876543210');
    expect(whatsAppNumber('09876543210')).toBe('919876543210');
    expect(whatsAppNumber('+91 98765-43210')).toBe('919876543210');
    expect(whatsAppNumber('+1 415 555 0100')).toBe('14155550100');
  });

  it('writes a reminder with the amount, customer, date and business', () => {
    const text = buildReminderMessage({ customerName: 'Asha', businessName: 'Trvyam', amountDue: 2500, saleDate: '12 Dec 2026' });
    expect(text).toContain('Dear Asha');
    expect(text).toContain('2,500');
    expect(text).toContain('your purchase dated 12 Dec 2026 with Trvyam');
    expect(buildReminderMessage({ customerName: 'A', businessName: '', amountDue: 10 })).toContain('pending for your purchase. Kindly');
  });

  it('opens the WhatsApp app first, then falls back to wa.me, and reports failure', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValueOnce(undefined);
    expect(await openWhatsAppChat('9876543210', 'Hi there')).toBe(true);
    expect(open).toHaveBeenLastCalledWith('whatsapp://send?phone=919876543210&text=Hi%20there');
    open.mockRejectedValueOnce(new Error('no app')).mockResolvedValueOnce(undefined);
    expect(await openWhatsAppChat('9876543210', 'Hi')).toBe(true);
    expect(open).toHaveBeenLastCalledWith('https://wa.me/919876543210?text=Hi');
    open.mockRejectedValue(new Error('nothing'));
    expect(await openWhatsAppChat('9876543210', 'Hi')).toBe(false);
    open.mockRestore();
  });
});
