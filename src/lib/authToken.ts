import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';

// expo-secure-store 는 웹을 지원하지 않으므로 웹(개발용)에서만 AsyncStorage 를 사용합니다.
const storage = {
    get: (key: string) =>
        Platform.OS === 'web' ? AsyncStorage.getItem(key) : SecureStore.getItemAsync(key),
    set: (key: string, value: string) =>
        Platform.OS === 'web' ? AsyncStorage.setItem(key, value) : SecureStore.setItemAsync(key, value),
    remove: (key: string) =>
        Platform.OS === 'web' ? AsyncStorage.removeItem(key) : SecureStore.deleteItemAsync(key),
};

export const getAccessToken = () => storage.get(ACCESS_TOKEN_KEY);
export const getRefreshToken = () => storage.get(REFRESH_TOKEN_KEY);

// 재발급 응답에 한 종류의 토큰만 포함되면 나머지 저장값은 유지합니다.
export const saveTokens = async (tokens: { access_token?: string | null; refresh_token?: string | null }) => {
    if (tokens.access_token) await storage.set(ACCESS_TOKEN_KEY, tokens.access_token);
    if (tokens.refresh_token) await storage.set(REFRESH_TOKEN_KEY, tokens.refresh_token);
};

export const clearTokens = async () => {
    await Promise.all([storage.remove(ACCESS_TOKEN_KEY), storage.remove(REFRESH_TOKEN_KEY)]);
};
