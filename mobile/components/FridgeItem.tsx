import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS } from '../constants';

interface Props {
  item: {
    id: string;
    product_name: string;
    quantity?: number;
    unit?: string;
    expiry_date?: string;
    category?: string;
  };
  onConsume?: () => void;
}

export function FridgeItem({ item, onConsume }: Props) {
  const today = new Date();
  const expiry = item.expiry_date ? new Date(item.expiry_date) : null;
  const daysLeft = expiry ? Math.ceil((expiry.getTime() - today.getTime()) / 86400000) : null;
  const isExpired = daysLeft !== null && daysLeft < 0;
  const isSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 3;

  return (
    <View style={[styles.row, isExpired && styles.expired, isSoon && !isExpired && styles.soon]}>
      <View style={styles.info}>
        <Text style={styles.name}>{item.product_name}</Text>
        <Text style={styles.qty}>{item.quantity}{item.unit ? ' ' + item.unit : ''}</Text>
        {isExpired && <Text style={styles.expiryBadge}>Expired — remove?</Text>}
        {isSoon && !isExpired && <Text style={styles.soonBadge}>⚠ Use soon ({daysLeft}d)</Text>}
      </View>
      <TouchableOpacity onPress={onConsume} style={styles.consumeBtn}>
        <Text style={styles.consumeText}>✓</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 10,
    padding: 14,
    marginVertical: 4,
    marginHorizontal: 16,
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: 'transparent',
  },
  expired: { borderLeftColor: COLORS.danger, backgroundColor: '#FFF5F5' },
  soon: { borderLeftColor: COLORS.warning, backgroundColor: '#FFFAF0' },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '500', color: COLORS.text },
  qty: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  expiryBadge: { fontSize: 11, color: COLORS.danger, marginTop: 4, fontWeight: '600' },
  soonBadge: { fontSize: 11, color: COLORS.warning, marginTop: 4 },
  consumeBtn: {
    backgroundColor: '#E8F5E9',
    borderRadius: 20,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consumeText: { color: COLORS.primary, fontWeight: '700', fontSize: 16 },
});
