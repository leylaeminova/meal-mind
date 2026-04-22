import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';

interface Props {
  visible: boolean;
  allergensDetected: string[];
  onConfirm: () => void;
  onCancel: () => void;
}

export function AllergyWarning({ visible, allergensDetected, onConfirm, onCancel }: Props) {
  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        <Text style={styles.icon}>⚠️</Text>
        <Text style={styles.title}>Allergy Alert</Text>
        <Text style={styles.body}>
          This product may contain allergens that match your profile:
        </Text>
        <View style={styles.allergenList}>
          {allergensDetected.map((a) => (
            <Text key={a} style={styles.allergen}>{a.replace('contains_', '').toUpperCase()}</Text>
          ))}
        </View>
        <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
          <Text style={styles.cancelText}>Don't Add</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.confirmBtn} onPress={onConfirm}>
          <Text style={styles.confirmText}>Add Anyway</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E53E3E',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  icon: { fontSize: 72, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '700', color: '#fff', marginBottom: 12 },
  body: { fontSize: 16, color: '#fff', textAlign: 'center', marginBottom: 24, opacity: 0.9 },
  allergenList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 40 },
  allergen: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  cancelBtn: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 48,
    marginBottom: 12,
    width: '100%',
    alignItems: 'center',
  },
  cancelText: { color: '#E53E3E', fontWeight: '700', fontSize: 16 },
  confirmBtn: {
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 48,
    width: '100%',
    alignItems: 'center',
  },
  confirmText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
