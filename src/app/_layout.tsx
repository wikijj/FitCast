import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { S } from '../strings';
import { AppProvider } from '../ui/AppContext';
import { C } from '../ui/theme';

export default function RootLayout() {
  return (
    <AppProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTransparent: false,
          headerStyle: { backgroundColor: C.bg },
          headerTintColor: C.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: C.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="add-clothing" options={{ title: S.addTitle }} />
        <Stack.Screen name="location" options={{ title: S.locationTitle }} />
        <Stack.Screen name="outfit" options={{ title: S.outfitTitle }} />
      </Stack>
    </AppProvider>
  );
}
