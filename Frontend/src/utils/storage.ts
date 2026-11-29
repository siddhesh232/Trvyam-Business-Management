import * as Keychain from 'react-native-keychain';
import { appConstants } from '../constants/appConstants';

/**
 * Secure session storage (iOS Keychain / Android Keystore). Only the REFRESH token is persisted; the short-lived
 * access token lives in memory. Tokens are never written to AsyncStorage or any unencrypted store.
 */
const options = { service: appConstants.keychainService };
const ACCOUNT = 'refresh-token';

export async function saveRefreshToken(token: string): Promise<void> {
  await Keychain.setGenericPassword(ACCOUNT, token, options);
}

export async function loadRefreshToken(): Promise<string | null> {
  const credentials = await Keychain.getGenericPassword(options);
  return credentials ? credentials.password : null;
}

export async function clearSession(): Promise<void> {
  await Keychain.resetGenericPassword(options);
}
