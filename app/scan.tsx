import { useCallback, useState } from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { CameraView, type BarcodeScanningResult, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';

import { AppButton } from '../components/AppButton';
import { colors, radius, spacing } from '../src/theme';
import { getProductByBarcode } from '../src/db/repositories/products';

const BARCODE_TYPES = [
  'upc_a',
  'upc_e',
  'ean13',
  'ean8',
  'code128',
  'code39',
  'code93',
  'itf14',
  'codabar',
  'pdf417',
  'datamatrix',
  'aztec',
  'qr',
] as const;

export default function ScanBarcodeScreen() {
  const db = useSQLiteContext();
  const [permission, requestPermission] = useCameraPermissions();
  const [isHandlingScan, setIsHandlingScan] = useState(false);
  const [lastScannedBarcode, setLastScannedBarcode] = useState('');
  const useModernIosScanner =
    Platform.OS === 'ios' && CameraView.isModernBarcodeScannerAvailable;

  const processScannedBarcode = useCallback(
    async (rawBarcode: string) => {
      if (isHandlingScan) {
        return;
      }

      const scannedBarcode = rawBarcode.trim();
      if (!scannedBarcode) {
        return;
      }

      setIsHandlingScan(true);
      setLastScannedBarcode(scannedBarcode);

      try {
        // This is the barcode matching step for the MVP:
        // every scan checks the local products table for an exact barcode match
        // before deciding whether to open an existing profile or create a new one.
        const existingProduct = await getProductByBarcode(db, scannedBarcode);

        if (existingProduct) {
          router.replace(`/product/${existingProduct.id}`);
          return;
        }

        router.replace({
          pathname: '/product/create',
          params: { barcode: scannedBarcode, source: 'scan' },
        });
      } catch (error) {
        console.error(error);
        setIsHandlingScan(false);
        Alert.alert('Scan failed', 'The barcode was read, but the app could not load the product record.');
      }
    },
    [db, isHandlingScan]
  );

  const handleBarcodeScanned = useCallback(
    async ({ data }: BarcodeScanningResult) => {
      await processScannedBarcode(data);
    },
    [processScannedBarcode]
  );

  const openModernScanner = useCallback(async () => {
    try {
      await CameraView.launchScanner({
        barcodeTypes: [...BARCODE_TYPES],
        isGuidanceEnabled: true,
        isHighlightingEnabled: true,
        isPinchToZoomEnabled: true,
      });
    } catch (error) {
      console.error(error);
      Alert.alert('Scanner unavailable', 'The iPhone barcode scanner could not be opened.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setIsHandlingScan(false);
      setLastScannedBarcode('');

      if (!permission?.granted || !useModernIosScanner) {
        return;
      }

      const subscription = CameraView.onModernBarcodeScanned(({ data }) => {
        void CameraView.dismissScanner();
        void processScannedBarcode(data);
      });

      void openModernScanner();

      return () => {
        subscription.remove();
        void CameraView.dismissScanner().catch(() => undefined);
      };
    }, [openModernScanner, permission?.granted, processScannedBarcode, useModernIosScanner])
  );

  if (!permission) {
    return <View style={styles.centered} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.permissionTitle}>Camera access is needed to scan barcodes.</Text>
        <Text style={styles.permissionText}>
          Allow camera access to look up products by UPC, EAN, Code 128, or QR code.
        </Text>
        <View style={styles.permissionActions}>
          <AppButton title="Allow Camera Access" onPress={requestPermission} />
          <AppButton title="Add Product Manually" variant="secondary" onPress={() => router.replace('/product/create')} />
        </View>
      </View>
    );
  }

  if (useModernIosScanner) {
    return (
      <View style={styles.centered}>
        <Text style={styles.permissionTitle}>Use the iPhone scanner</Text>
        <Text style={styles.permissionText}>
          This mode uses Apple&apos;s built-in scanner, which is usually better for clothing tags and narrow barcodes.
        </Text>
        <View style={styles.permissionActions}>
          <AppButton title="Open Scanner" onPress={() => void openModernScanner()} />
        </View>
        <Text style={styles.instructionsHint}>
          {lastScannedBarcode ? `Last scanned: ${lastScannedBarcode}` : 'If the scanner closes, tap Open Scanner again.'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        autofocus="on"
        barcodeScannerSettings={{ barcodeTypes: [...BARCODE_TYPES] }}
        onBarcodeScanned={handleBarcodeScanned}
      />

      <View style={styles.overlay}>
        <View style={styles.frameContainer}>
          <View style={styles.frame} />
        </View>

        <View style={styles.instructionsCard}>
          <Text style={styles.instructionsTitle}>Aim the barcode inside the frame</Text>
          <Text style={styles.instructionsText}>
            Existing barcodes open the saved product.{'\n'}
            New barcodes prompt you to create a profile for this product.
          </Text>

          <Text style={styles.instructionsHint}>
            {lastScannedBarcode
              ? `Last scanned: ${lastScannedBarcode}`
              : 'Supports UPC, EAN, Code 128, and QR.'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#000',
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    padding: spacing.lg,
  },
  frameContainer: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  instructionsCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    borderRadius: radius.lg,
    gap: spacing.md,
    padding: spacing.lg,
  },
  instructionsTitle: {
    color: colors.surface,
    fontSize: 20,
    fontWeight: '700',
  },
  instructionsText: {
    color: colors.surfaceMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  frame: {
    alignSelf: 'center',
    borderColor: '#f8fafc',
    borderRadius: radius.md,
    borderWidth: 2,
    height: 180,
    width: '82%',
  },
  instructionsHint: {
    color: colors.surfaceMuted,
    fontSize: 13,
  },
  centered: {
    alignItems: 'center',
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  permissionTitle: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  permissionText: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  permissionActions: {
    gap: spacing.md,
    width: '100%',
  },
});
