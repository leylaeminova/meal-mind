import { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

export default function RootLayout() {
  useEffect(() => {
    SecureStore.getItemAsync('jwt').then((token) => {
      if (token) router.replace('/(tabs)/home');
      else router.replace('/(auth)/signin');
    });
  }, []);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(onboarding)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="suggest" />
      <Stack.Screen name="meal/[id]" />
      <Stack.Screen name="fridge/add" />
      <Stack.Screen name="history" />
    </Stack>
  );
}
