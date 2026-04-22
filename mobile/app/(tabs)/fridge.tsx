import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useState, useCallback } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { api } from '../../services/api';
import { FridgeItem } from '../../components/FridgeItem';
import { COLORS } from '../../constants';

export default function Fridge() {
  const [items, setItems] = useState<any[]>([]);

  useFocusEffect(useCallback(() => { loadItems(); }, []));

  async function loadItems() {
    try {
      const data = await api.get<any[]>('/api/fridge');
      setItems(data);
    } catch {}
  }

  async function consume(id: string) {
    await api.patch(`/api/fridge/${id}/consume`, {});
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Fridge</Text>
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => <FridgeItem item={item} onConsume={() => consume(item.id)} />}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={<Text style={styles.empty}>No items in fridge. Add some after shopping!</Text>}
      />
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/fridge/add')}>
        <Text style={styles.fabText}>+ Add Item</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 60 },
  header: { fontSize: 28, fontWeight: '800', color: COLORS.text, paddingHorizontal: 20, marginBottom: 16 },
  empty: { textAlign: 'center', color: COLORS.muted, marginTop: 60, paddingHorizontal: 40, lineHeight: 22 },
  fab: { position: 'absolute', bottom: 24, right: 20, backgroundColor: COLORS.primary, borderRadius: 24, paddingVertical: 14, paddingHorizontal: 20 },
  fabText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
