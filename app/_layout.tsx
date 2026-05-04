import 'react-native-reanimated';

import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { migrateDbIfNeeded } from '../src/db/migrations';
import { colors } from '../src/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SQLiteProvider databaseName="store-inventory-tracker.db" onInit={migrateDbIfNeeded}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.surface },
            headerShadowVisible: false,
            headerTintColor: colors.textPrimary,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" options={{ title: 'Prom and Wedding Inventory Tracker' }} />
          <Stack.Screen name="scan" options={{ title: 'Scan Barcode' }} />
          <Stack.Screen name="inventory" options={{ title: 'Inventory' }} />
          <Stack.Screen name="history" options={{ title: 'History' }} />
          <Stack.Screen name="product/create" options={{ title: 'Create Product' }} />
          <Stack.Screen name="product/[id]" options={{ title: 'Product Detail' }} />
          <Stack.Screen name="product/edit/[id]" options={{ title: 'Edit Product' }} />
        </Stack>
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}
