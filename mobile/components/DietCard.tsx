import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS } from '../constants';

interface DietCardProps {
  id: string;
  icon: string;
  label: string;
  description: string;
  selected: boolean;
  onPress: () => void;
}

export function DietCard({ icon, label, description, selected, onPress }: DietCardProps) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.card, selected && styles.selected]}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
      <Text style={styles.description}>{description}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '47%',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    margin: '1.5%',
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  selected: {
    borderColor: COLORS.primary,
    backgroundColor: '#F0FAF4',
  },
  icon: { fontSize: 32, marginBottom: 8 },
  label: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  labelSelected: { color: COLORS.primary },
  description: { fontSize: 11, color: COLORS.muted, textAlign: 'center' },
});
