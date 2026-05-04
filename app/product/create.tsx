import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { ProductForm } from '../../components/ProductForm';
import { DuplicateBarcodeError, createProduct } from '../../src/services/inventoryService';
import type { ProductFormValues } from '../../src/types/inventory';

export default function CreateProductScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ barcode?: string; source?: string }>();
  const initialBarcode = typeof params.barcode === 'string' ? params.barcode : '';
  const isBarcodeNotFoundFlow = initialBarcode.length > 0 && params.source === 'scan';

  const handleSubmit = async (values: ProductFormValues) => {
    try {
      const product = await createProduct(db, values);
      router.replace(`/product/${product.id}`);
    } catch (error) {
      if (error instanceof DuplicateBarcodeError) {
        Alert.alert(
          'Barcode already exists',
          'That barcode is already linked to a saved product. Opening the existing record now.'
        );
        router.replace(`/product/${error.existingProduct.id}`);
        return;
      }

      console.error(error);
      Alert.alert('Save failed', 'The product could not be saved. Please try again.');
    }
  };

  return (
    <ProductForm
      title={isBarcodeNotFoundFlow ? 'Barcode not found' : 'Create Product'}
      subtitle={
        isBarcodeNotFoundFlow
          ? 'This barcode is not in the local database yet. Create a product profile to save it for future scans.'
          : 'Add a new product manually or finish setting up a new barcode.'
      }
      submitLabel="Save Product"
      initialValues={{ barcode: initialBarcode }}
      onSubmit={handleSubmit}
    />
  );
}
