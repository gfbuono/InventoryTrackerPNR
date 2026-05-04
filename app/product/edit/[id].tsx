import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';

import { AppButton } from '../../../components/AppButton';
import { ProductForm } from '../../../components/ProductForm';
import { getProductById } from '../../../src/db/repositories/products';
import { deleteProduct, DuplicateBarcodeError, updateProduct } from '../../../src/services/inventoryService';
import type { Product, ProductFormValues } from '../../../src/types/inventory';
import { colors, spacing } from '../../../src/theme';

export default function EditProductScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id: string }>();
  const productId = params.id;

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);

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

  const handleSubmit = async (values: ProductFormValues) => {
    if (!product) {
      return;
    }

    try {
      const updated = await updateProduct(db, product.id, values);
      router.replace(`/product/${updated.id}`);
    } catch (error) {
      if (error instanceof DuplicateBarcodeError) {
        Alert.alert(
          'Barcode already exists',
          'That barcode is already linked to another saved product. Opening the existing record now.'
        );
        router.replace(`/product/${error.existingProduct.id}`);
        return;
      }

      console.error(error);
      Alert.alert('Save failed', 'The product changes could not be saved. Please try again.');
    }
  };

  const confirmDelete = () => {
    if (!product || isDeleting) {
      return;
    }

    Alert.alert(
      'Delete product?',
      'This will remove the product and its inventory history from local storage. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Product',
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            try {
              await deleteProduct(db, product.id);
              router.replace('/inventory');
            } catch (error) {
              console.error(error);
              setIsDeleting(false);
              Alert.alert('Delete failed', 'The product could not be deleted. Please try again.');
            }
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <View style={{ alignItems: 'center', backgroundColor: colors.background, flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!product) {
    return (
      <View
        style={{
          alignItems: 'center',
          backgroundColor: colors.background,
          flex: 1,
          gap: spacing.md,
          justifyContent: 'center',
          padding: spacing.lg,
        }}
      >
        <Text style={{ color: colors.textPrimary, fontSize: 22, fontWeight: '700' }}>Product not found</Text>
        <Text style={{ color: colors.textSecondary, fontSize: 15, lineHeight: 22, textAlign: 'center' }}>
          The product record could not be loaded.
        </Text>
        <AppButton title="Back to Inventory" onPress={() => router.replace('/inventory')} />
      </View>
    );
  }

  return (
    <ProductForm
      title="Edit Product"
      subtitle="Update product details without removing the inventory history."
      submitLabel="Save Changes"
      initialValues={{
        barcode: product.barcode,
        productName: product.productName,
        category: product.category,
        size: product.size,
        color: product.color,
        quantity: String(product.quantity),
        notes: product.notes,
      }}
      onSubmit={handleSubmit}
      footerContent={
        <AppButton
          title={isDeleting ? 'Deleting...' : 'Delete Product'}
          onPress={confirmDelete}
          variant="danger"
          disabled={isDeleting}
        />
      }
    />
  );
}
