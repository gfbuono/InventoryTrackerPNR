import { router } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { spacing } from '../src/theme';

export default function HomeScreen() {
  return (
    <Screen>
      <View style={styles.logoSection}>
        <Image
          source={require('../assets/images/back_logo_full_compress.webp')}
          style={styles.footerLogo}
          resizeMode="contain"
        />
      </View>

      <View style={styles.actions}>
        <AppButton title="Scan Barcode" onPress={() => router.push('/scan')} />
        <AppButton title="View Inventory" variant="secondary" onPress={() => router.push('/inventory')} />
        <AppButton
          title="Add Product Manually"
          variant="secondary"
          onPress={() => router.push('/product/create')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: spacing.md,
    marginBottom: spacing.md,
    marginTop: 'auto',
  },
  logoSection: {
    paddingTop: 0,
    paddingBottom: 0,
  },
  footerLogo: {
    alignSelf: 'center',
    height: 550,
    width: '130%',
  },
});
