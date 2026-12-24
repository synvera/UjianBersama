import * as SecureStore from 'expo-secure-store';

const KEYS = {
  ACCESS_TOKEN: 'ub_access_token',
  DEVICE_ID: 'ub_device_id',
  REMEMBER_ME: 'ub_remember_me',
  SAVED_USERNAME: 'ub_saved_username',
};

function generateDeviceId(): string {
  const randomPart = () =>
    Math.random().toString(36).substring(2, 10) +
    Math.random().toString(36).substring(2, 10);
  return `dev-${Date.now().toString(36)}-${randomPart()}`;
}

export const storage = {
  async getOrCreateDeviceId(): Promise<string> {
    let deviceId = await SecureStore.getItemAsync(KEYS.DEVICE_ID);
    if (!deviceId) {
      deviceId = generateDeviceId();
      await SecureStore.setItemAsync(KEYS.DEVICE_ID, deviceId);
    }
    return deviceId;
  },

  async saveToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(KEYS.ACCESS_TOKEN, token);
  },

  async getToken(): Promise<string | null> {
    return SecureStore.getItemAsync(KEYS.ACCESS_TOKEN);
  },

  async clearToken(): Promise<void> {
    await SecureStore.deleteItemAsync(KEYS.ACCESS_TOKEN);
  },

  async saveRememberMe(remember: boolean, username?: string): Promise<void> {
    await SecureStore.setItemAsync(KEYS.REMEMBER_ME, remember ? '1' : '0');
    if (remember && username) {
      await SecureStore.setItemAsync(KEYS.SAVED_USERNAME, username);
    } else {
      await SecureStore.deleteItemAsync(KEYS.SAVED_USERNAME);
    }
  },

  async getRememberedUsername(): Promise<string | null> {
    const remember = await SecureStore.getItemAsync(KEYS.REMEMBER_ME);
    if (remember === '1') {
      return SecureStore.getItemAsync(KEYS.SAVED_USERNAME);
    }
    return null;
  },
};