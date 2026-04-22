import * as SecureStore from 'expo-secure-store';
import { api } from './api';

export async function signIn(email: string, password: string): Promise<{ token: string; onboarding_done: boolean }> {
  const result = await api.post<{ token: string; onboarding_done: boolean }>('/auth/login', { email, password });
  await SecureStore.setItemAsync('jwt', result.token);
  return result;
}

export async function register(email: string, password: string, display_name?: string): Promise<{ token: string; onboarding_done: boolean }> {
  const result = await api.post<{ token: string; onboarding_done: boolean }>('/auth/register', { email, password, display_name });
  await SecureStore.setItemAsync('jwt', result.token);
  return result;
}

export async function guestSignIn(): Promise<{ token: string; onboarding_done: boolean }> {
  const storedGuestId = await SecureStore.getItemAsync('guest_user_id');
  const result = await api.post<{ token: string; onboarding_done: boolean; guest_id?: string }>('/auth/guest', { guest_id: storedGuestId });
  await SecureStore.setItemAsync('jwt', result.token);
  if (result.guest_id) await SecureStore.setItemAsync('guest_user_id', result.guest_id);
  return result;
}

export async function claimAccount(email: string, password: string, displayName?: string): Promise<void> {
  const result = await api.post<{ token: string }>('/auth/claim', { email, password, display_name: displayName });
  await SecureStore.setItemAsync('jwt', result.token);
  await SecureStore.deleteItemAsync('guest_user_id');
}

export function isGuestToken(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return !!payload.is_guest;
  } catch {
    return false;
  }
}

export async function signOut(): Promise<void> {
  await SecureStore.deleteItemAsync('jwt');
}

export async function getStoredToken(): Promise<string | null> {
  return SecureStore.getItemAsync('jwt');
}
