import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';

import { AppButton } from '../../components/AppButton';
import { QuantityModal } from '../../components/QuantityModal';
import { getProductById } from '../../src/db/repositories/products';
import { addToProductQuantity, removeFromProductQuantity, setProductQuantity } from '../../src/services/inventoryService';
import type { Product } from '../../src/types/inventory';
import { colors, radius, spacing } from '../../src/theme';
import { formatDateTime } from '../../src/utils/format';

export default function ProductDetailScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id: string }>();
  const productId = params.id;

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isQuantityModalVisible, setIsQuantityModalVisible] = useState(false);

  const loadProduct = useCallback(async () => {
    if (!productId) {
      return;
    }

    setIsLoading(true);
    try {
      const nextProduct = await getProductById(db, productId);
      setProduct(nextProduct);
    } finally {
      setIsLoading(false);
    }
  }, [db, productId]);

  useFocusEffect(
    useCallback(() => {
      loadProduct();
    }, [loadProduct])
  );

  const handleAddOne = async () => {
    if (!product) {
      return;
    }

    try {
      const nextProduct = await addToProductQuantity(db, product.id, 1);
      setProduct(nextProduct);
    } catch (error) {
      console.error(error);
      Alert.alert('Update failed', 'The quantity could not be increased.');
    }
  };

  const handleRemoveOne = async () => {
    if (!product) {
      return;
    }

    try {
      const nextProduct = await removeFromProductQuantity(db, product.id, 1);
      setProduct(nextProduct);
    } catch (error) {
      console.error(error);
      Alert.alert('Update failed', 'The quantity could not be decreased.');
    }
  };

  const handleSetQuantity = async (quantity: number) => {
    if (!product) {
      return;
    }

    try {
      const nextProduct = await setProductQuantity(db, product.id, quantity);
      setProduct(nextProduct);
      setIsQuantityModalVisible(false);
    } catch (error) {
      console.error(error);
      Alert.alert('Update failed', 'The quantity could not be set.');
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingState}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={styles.loadingState}>
        <Text style={styles.notFoundTitle}>Product not found</Text>
        <AppButton title="View Inventory" onPress={() => router.replace('/inventory')} />
      </View>
    );
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerCard}>
          <Text style={styles.productName}>{product.productName}</Text>
          <Text style={styles.productBarcode}>Barcode: {product.barcode}</Text>
          <View style={styles.quantityBadge}>
            <Text style={styles.quantityBadgeText}>Current quantity: {product.quantity}</Text>
          </View>
        </View>

        <View style={styles.detailsCard}>
          <DetailRow label="Category" value={product.category} />
          <DetailRow label="Size" value={product.size} />
          <DetailRow label="Color" value={product.color} />
          <DetailRow label="Notes" value={product.notes} multiline />
          <DetailRow label="Created" value={formatDateTime(product.createdAt)} />
          <DetailRow label="Updated" value={formatDateTime(product.updatedAt)} />
        </View>

        <View style={styles.actions}>
          <AppButton title="Add 1" onPress={handleAddOne} />
          <AppButton title="Remove 1" variant="secondary" onPress={handleRemoveOne} disabled={product.quantity === 0} />
          <AppButton title="Set Quantity" variant="secondary" onPress={() => setIsQuantityModalVisible(true)} />
          <AppButton title="Edit Product" variant="secondary" onPress={() => router.push(`/product/edit/${product.id}`)} />
          <AppButton
            title="View History"
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: '/history',
                params: { productId: product.id, productName: product.productName },
              })
            }
          />
        </View>
      </ScrollView>

      <QuantityModal
        visible={isQuantityModalVisible}
        currentQuantity={product.quantity}
        onClose={() => setIsQuantityModalVisible(false)}
        onSave={handleSetQuantity}
      />
    </>
  );
}

function DetailRow({
  label,
  value,
  multiline = false,
}: {
  label: string;
  value: string | number;
  multiline?: boolean;
}) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, multiline ? styles.detailValueMultiline : null]}>
        {String(value) || '-'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  loadingState: {
    alignItems: 'center',
    backgroundColor: colors.background,
    flex: 1,
    gap: spacing.md,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  notFoundTitle: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
  },
  headerCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  productName: {
    color: colors.textPrimary,
    fontSize: 26,
    fontWeight: '700',
  },
  productBarcode: {
    color: colors.textSecondary,
    fontSize: 15,
  },
  quantityBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  quantityBadgeText: {
    color: colors.primaryText,
    fontSize: 14,
    fontWeight: '700',
  },
  detailsCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg,
  },
  detailRow: {
    gap: spacing.xs,
  },
  detailLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  detailValue: {
    color: colors.textPrimary,
    fontSize: 16,
    lineHeight: 23,
  },
  detailValueMultiline: {
    minHeight: 40,
  },
  actions: {
    gap: spacing.md,
  },
});
