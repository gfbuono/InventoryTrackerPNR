import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AppButton } from './AppButton';
import { colors, radius, spacing } from '../src/theme';

type QuantityModalProps = {
  visible: boolean;
  currentQuantity: number;
  onClose: () => void;
  onSave: (quantity: number) => Promise<void>;
};

export function QuantityModal({ visible, currentQuantity, onClose, onSave }: QuantityModalProps) {
  const [quantityInput, setQuantityInput] = useState(String(currentQuantity));
  const [validationMessage, setValidationMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setQuantityInput(String(currentQuantity));
      setValidationMessage('');
    }
  }, [currentQuantity, visible]);

  const handleSave = async () => {
    const parsedQuantity = Number.parseInt(quantityInput, 10);
    if (Number.isNaN(parsedQuantity) || parsedQuantity < 0) {
      setValidationMessage('Enter a whole number that is 0 or higher.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(parsedQuantity);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Set Quantity</Text>
          <Text style={styles.subtitle}>Update the current quantity for this barcode-tracked product.</Text>

          <TextInput
            keyboardType="number-pad"
            value={quantityInput}
            onChangeText={setQuantityInput}
            style={styles.input}
            placeholder="0"
            placeholderTextColor={colors.textMuted}
          />

          {validationMessage ? <Text style={styles.validation}>{validationMessage}</Text> : null}

          <View style={styles.actions}>
            <Pressable style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
            <View style={styles.saveButton}>
              <AppButton title={isSaving ? 'Saving...' : 'Save'} onPress={handleSave} disabled={isSaving} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    gap: spacing.md,
    padding: spacing.lg,
    width: '100%',
  },
  title: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
  },
  input: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.textPrimary,
    fontSize: 18,
    minHeight: 52,
    paddingHorizontal: spacing.md,
  },
  validation: {
    color: colors.danger,
    fontSize: 14,
  },
  actions: {
    gap: spacing.sm,
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  cancelButtonText: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: '600',
  },
  saveButton: {
    width: '100%',
  },
});
