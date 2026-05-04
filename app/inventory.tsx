import { useCallback, useDeferredValue, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';

import { Screen } from '../components/Screen';
import { searchProducts } from '../src/db/repositories/products';
import type { Product } from '../src/types/inventory';
import { colors, radius, spacing } from '../src/theme';

export default function InventoryScreen() {
  const db = useSQLiteContext();
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    try {
      const nextProducts = await searchProducts(db, deferredSearchTerm);
      setProducts(nextProducts);
    } finally {
      setIsLoading(false);
    }
  }, [db, deferredSearchTerm]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [loadProducts])
  );

  return (
    <Screen>
      <View style={styles.searchCard}>
        <Text style={styles.searchLabel}>Search inventory</Text>
        <TextInput
          value={searchTerm}
          onChangeText={setSearchTerm}
          placeholder="Search by name, barcode, size, color, or category"
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
        />
      </View>

      {isLoading ? (
        <View style={styles.loadingState}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          contentContainerStyle={products.length === 0 ? styles.emptyList : styles.list}
          renderItem={({ item }) => {
            const isLowStock = item.quantity <= 1;

            return (
              <Pressable style={styles.productCard} onPress={() => router.push(`/product/${item.id}`)}>
                <View style={styles.productHeader}>
                  <Text style={styles.productName}>{item.productName}</Text>
                  {isLowStock ? <Text style={styles.lowStockBadge}>Low stock</Text> : null}
                </View>

                <Text style={styles.productMeta}>
                  {item.category}
                  {item.size ? ` | ${item.size}` : ''}
                  {item.color ? ` | ${item.color}` : ''}
                </Text>

                <Text style={styles.productMeta}>Barcode: {item.barcode}</Text>

                <View style={styles.productFooter}>
                  <Text style={styles.quantityText}>Qty: {item.quantity}</Text>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No products found</Text>
              <Text style={styles.emptyText}>
                Scan a barcode or add a product manually to start building the inventory database.
              </Text>
            </View>
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.lg,
    padding: spacing.md,
  },
  searchLabel: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  searchInput: {
    color: colors.textPrimary,
    fontSize: 16,
    paddingVertical: spacing.sm,
  },
  loadingState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  list: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  productCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.md,
  },
  productHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  productName: {
    color: colors.textPrimary,
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
  },
  lowStockBadge: {
    backgroundColor: colors.warningSoft,
    borderRadius: radius.pill,
    color: colors.warningText,
    fontSize: 12,
    fontWeight: '700',
    overflow: 'hidden',
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  productMeta: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  quantityText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
});
