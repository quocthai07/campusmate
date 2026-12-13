import { NativeModules, Platform, TurboModuleRegistry } from 'react-native';

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
const hasNativeGoogleModule =
  Platform.OS === 'android' &&
  Boolean(TurboModuleRegistry.get('RNGoogleSignin') ?? NativeModules.RNGoogleSignin);

export const googleAvailable = hasNativeGoogleModule && Boolean(webClientId);

export async function requestGoogleIdToken(): Promise<string | null> {
  if (!googleAvailable) {
    throw new Error('Đăng nhập Google cần bản APK Android có Google SDK và EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID.');
  }

  let statusCodes: Record<string, string> | undefined;
  try {
    const googleSigninModule = await import('@react-native-google-signin/google-signin');
    const { GoogleSignin, isSuccessResponse } = googleSigninModule;
    statusCodes = googleSigninModule.statusCodes;

    GoogleSignin.configure({ webClientId });
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const result = await GoogleSignin.signIn();
    if (!isSuccessResponse(result)) return null;
    if (result.data.idToken) return result.data.idToken;
    throw new Error('Không nhận được mã xác thực (ID token) từ Google. Kiểm tra lại Web Client ID.');
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Không nhận được mã xác thực')) {
      throw error;
    }

    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : undefined;

    if (code && statusCodes?.SIGN_IN_CANCELLED && code === statusCodes.SIGN_IN_CANCELLED) {
      return null;
    }
    if (code && statusCodes?.IN_PROGRESS && code === statusCodes.IN_PROGRESS) {
      throw new Error('Yêu cầu đăng nhập Google đang được xử lý.');
    }
    if (code && statusCodes?.PLAY_SERVICES_NOT_AVAILABLE && code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new Error('Thiết bị chưa có hoặc cần cập nhật Google Play Services để đăng nhập Google.');
    }
    if (code === '10' || code === 'DEVELOPER_ERROR') {
      throw new Error(
        'Lỗi cấu hình Google OAuth Android (mã 10 - DEVELOPER_ERROR). Kiểm tra OAuth Client loại Android (package com.campusmate.app + đúng SHA-1 của APK) và Web Client ID trên Google Cloud.',
      );
    }
    if (code === '7' || code === 'NETWORK_ERROR') {
      throw new Error('Không kết nối được tới dịch vụ Google. Kiểm tra mạng rồi thử lại.');
    }
    if (code === '12500') {
      throw new Error(
        'Google từ chối đăng nhập (mã 12500). Kiểm tra màn hình đồng ý OAuth và danh sách người dùng thử (Test users) trên Google Cloud.',
      );
    }

    const suffix = code ? ` (mã ${code})` : '';
    throw new Error(
      `Không thể đăng nhập Google${suffix}. Hãy kiểm tra Google Play Services và cấu hình OAuth của bản Android.`,
    );
  }
}

export async function signOutGoogle(): Promise<void> {
  if (!googleAvailable) return;
  try {
    const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
    GoogleSignin.configure({ webClientId });
    await GoogleSignin.signOut();
  } catch {
    // Vẫn cho phép đăng xuất CampusMate khi Google SDK gặp lỗi.
  }
}
