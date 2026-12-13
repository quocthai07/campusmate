import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
export const googleAvailable = Platform.OS === 'android' && !!webClientId
  && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

export async function requestGoogleIdToken(): Promise<string | null> {
  if (!googleAvailable) throw new Error('Đăng nhập Google cần bản Android đã cấu hình OAuth.');
  // Keep the native SDK out of startup on Expo Go and web.
  try {
    const { GoogleSignin, isSuccessResponse } = await import('@react-native-google-signin/google-signin');
    GoogleSignin.configure({ webClientId });
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const result = await GoogleSignin.signIn();
    if (!isSuccessResponse(result)) return null;
    if (result.data.idToken) return result.data.idToken;
  } catch {
    throw new Error('Không thể đăng nhập Google. Hãy kiểm tra Google Play và cấu hình OAuth của bản Android.');
  }
  throw new Error('Không nhận được thông tin đăng nhập từ Google. Hãy kiểm tra Web Client ID.');
}
