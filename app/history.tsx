import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';

import { Screen } from '../components/Screen';
import { getTransactions } from '../src/db/repositories/transactions';
import { formatDateTime } from '../src/utils/format';
import type { InventoryTransactionWithProduct } from '../src/types/inventory';
import { colors, radius, spacing } from '../src/theme';

export default function HistoryScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ productId?: string; productName?: string }>();
  const productId = typeof params.productId === 'string' ? params.productId : undefined;
  const productName = typeof params.productName === 'string' ? params.productName : undefined;

  const [transactions, setTransactions] = useState<InventoryTransactionWithProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadTransactions = useCallback(async () => {
    setIsLoading(true);
    try {
      const nextTransactions = await getTransactions(db, productId);
      setTransactions(nextTransactions);
    } finally {
      setIsLoading(false);
    }
  }, [db, productId]);

  useFocusEffect(
    useCallback(() => {
      loadTransactions();
    }, [loadTransactions])
  );

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>{productId ? 'Product History' : 'Inventory History'}</Text>
        <Text style={styles.subtitle}>
          {productId && productName
            ? `Showing transactions for ${productName}.`
            : 'Every quantity change and product edit is stored here.'}
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.loadingState}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={(item) => item.id}
          contentContainerStyle={transactions.length === 0 ? styles.emptyList : styles.list}
          renderItem={({ item }) => (
            <View style={styles.transactionCard}>
              <View style={styles.row}>
                <Text style={styles.actionType}>{item.actionType.toUpperCase()}</Text>
                <Text style={styles.timestamp}>{formatDateTime(item.createdAt)}</Text>
              </View>

              <Text style={styles.productName}>{item.productName}</Text>
              <Text style={styles.meta}>Barcode: {item.barcode}</Text>
              <Text style={styles.meta}>
                Quantity: {item.quantityBefore} -> {item.quantityAfter}
              </Text>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No history yet</Text>
              <Text style={styles.emptyText}>
                Once products are created or quantities change, history entries will appear here.
              </Text>
            </View>
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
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
  transactionCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.xs,
    padding: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  actionType: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  timestamp: {
    color: colors.textMuted,
    fontSize: 12,
  },
  productName: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  meta: {
    color: colors.textSecondary,
    fontSize: 14,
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
