import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS } from '../constants';

interface Ingredient { name: string; quantity: string; unit: string }
interface MealCardProps {
  meal: {
    name: string;
    cuisine_type: string;
    prep_time_mins: number;
    brief_description: string;
    dietary_compatible: boolean;
    uses_expiring?: boolean;
    type?: string;
  };
  selected?: boolean;
  onPress?: () => void;
}

export function MealCard({ meal, selected, onPress }: MealCardProps) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.card, selected && styles.selected]}>
      <View style={styles.header}>
        <Text style={styles.name}>{meal.name}</Text>
        <Text style={styles.time}>{meal.prep_time_mins} min</Text>
      </View>
      <View style={styles.badges}>
        <Text style={styles.cuisineBadge}>{meal.cuisine_type}</Text>
        {meal.uses_expiring && <Text style={styles.expiringBadge}>⚠ Uses expiring</Text>}
        {meal.type === 'order' && <Text style={styles.orderBadge}>Order</Text>}
      </View>
      <Text style={styles.description} numberOfLines={2}>{meal.brief_description}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    marginVertical: 6,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  selected: {
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  name: { fontSize: 16, fontWeight: '600', color: COLORS.text, flex: 1 },
  time: { fontSize: 13, color: COLORS.muted },
  badges: { flexDirection: 'row', gap: 6, marginBottom: 8, flexWrap: 'wrap' },
  cuisineBadge: {
    backgroundColor: '#E8F5E9',
    color: COLORS.primary,
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    fontWeight: '500',
  },
  expiringBadge: {
    backgroundColor: '#FFF3E0',
    color: COLORS.warning,
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  orderBadge: {
    backgroundColor: '#E3F2FD',
    color: '#1565C0',
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  description: { fontSize: 13, color: COLORS.muted, lineHeight: 18 },
});
