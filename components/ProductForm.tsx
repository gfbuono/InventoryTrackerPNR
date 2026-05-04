import type { ReactNode } from 'react';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from './AppButton';
import { FormField } from './FormField';
import { PRODUCT_CATEGORIES } from '../src/constants/categories';
import { colors, radius, spacing } from '../src/theme';
import type { ProductCategory, ProductFormValues } from '../src/types/inventory';

type ProductFormProps = {
  title: string;
  subtitle: string;
  submitLabel: string;
  initialValues?: Partial<ProductFormValues>;
  onSubmit: (values: ProductFormValues) => Promise<void>;
  footerContent?: ReactNode;
};

const DEFAULT_VALUES: ProductFormValues = {
  barcode: '',
  productName: '',
  category: 'Other',
  size: '',
  color: '',
  quantity: '',
  notes: '',
  location: '',
};

export function ProductForm({
  title,
  subtitle,
  submitLabel,
  initialValues,
  onSubmit,
  footerContent,
}: ProductFormProps) {
  const startingValues = { ...DEFAULT_VALUES, ...initialValues };

  const [barcode, setBarcode] = useState(startingValues.barcode);
  const [productName, setProductName] = useState(startingValues.productName);
  const [category, setCategory] = useState<ProductCategory>(startingValues.category);
  const [size, setSize] = useState(startingValues.size);
  const [color, setColor] = useState(startingValues.color);
  const [quantity, setQuantity] = useState(startingValues.quantity);
  const [notes, setNotes] = useState(startingValues.notes);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async () => {
    if (!barcode.trim()) {
      Alert.alert('Barcode required', 'Please enter a barcode before saving.');
      return;
    }

    if (!productName.trim()) {
      Alert.alert('Product name required', 'Please enter a product name before saving.');
      return;
    }

    if (quantity.trim()) {
      const parsedQuantity = Number.parseInt(quantity, 10);
      if (Number.isNaN(parsedQuantity) || parsedQuantity < 0) {
        Alert.alert('Invalid quantity', 'Quantity must be a whole number that is 0 or higher.');
        return;
      }
    }

    setIsSaving(true);
    try {
      await onSubmit({
        barcode,
        productName,
        category,
        size,
        color,
        quantity,
        location: '',
        notes,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>

      <View style={styles.formCard}>
        <FormField
          label="Barcode"
          value={barcode}
          onChangeText={setBarcode}
          placeholder="Scan or type the barcode"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <FormField
          label="Product name"
          value={productName}
          onChangeText={setProductName}
          placeholder="Example: Navy Slim Fit Jacket"
        />

        <View style={styles.categorySection}>
          <Text style={styles.categoryLabel}>Category</Text>
          <View style={styles.categoryGrid}>
            {PRODUCT_CATEGORIES.map((option) => {
              const isSelected = option === category;

              return (
                <Pressable
                  key={option}
                  onPress={() => setCategory(option)}
                  style={[styles.categoryChip, isSelected ? styles.categoryChipSelected : null]}
                >
                  <Text style={[styles.categoryChipText, isSelected ? styles.categoryChipTextSelected : null]}>
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <FormField label="Size" value={size} onChangeText={setSize} placeholder="Example: 40R, Medium, 10" />
        <FormField label="Color" value={color} onChangeText={setColor} placeholder="Example: Black, White, Navy" />
        <FormField
          label="Quantity"
          value={quantity}
          onChangeText={setQuantity}
          placeholder="Leave blank to default to 0"
          keyboardType="number-pad"
        />
        <FormField
          label="Notes"
          value={notes}
          onChangeText={setNotes}
          placeholder="Optional notes"
          multiline
        />
      </View>

      <View style={styles.footerActions}>
        <AppButton title={isSaving ? 'Saving...' : submitLabel} onPress={handleSubmit} disabled={isSaving} />
        {footerContent}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  header: {
    gap: spacing.sm,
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
  formCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg,
  },
  categorySection: {
    gap: spacing.sm,
  },
  categoryLabel: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  categoryChipSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  categoryChipText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  categoryChipTextSelected: {
    color: colors.primaryText,
  },
  footerActions: {
    gap: spacing.md,
  },
});
