import {
  View, Text, StyleSheet, SectionList, TouchableOpacity, ActivityIndicator,
  Modal, TextInput, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { DatePickerField } from '../../components/DatePickerField';
import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from '../../services/api';
import { AllergyWarning } from '../../components/AllergyWarning';
import { COLORS } from '../../constants';

const CATEGORIES = ['produce', 'meat', 'fish', 'dairy', 'dairy_alt', 'pantry', 'frozen', 'other'];
const UNITS = ['g', 'kg', 'ml', 'L', 'pcs', 'pkg'];

interface Item { name: string; quantity: string; unit: string; checked: boolean; allergen_warning: boolean; category?: string; meal?: string }

function guessCategory(sectionTitle: string): string {
  const t = sectionTitle.toLowerCase();
  for (const c of CATEGORIES) {
    if (t.includes(c.replace('_', ' ')) || t.includes(c)) return c;
  }
  return 'pantry';
}

export default function Shopping() {
  const [grouped, setGrouped] = useState<Record<string, Item[]>>({});
  const [planId, setPlanId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // modal state
  const [modalItem, setModalItem] = useState<(Item & { sectionTitle: string }) | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('pantry');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('pcs');
  const [expiry, setExpiry] = useState('');
  const [saving, setSaving] = useState(false);
  const [allergyWarning, setAllergyWarning] = useState<{ triggered: boolean; allergens_detected: string[] } | null>(null);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    api.get<any>('/api/meals/history').then((history: any[]) => {
      const confirmed = history.find((p) => p.status === 'confirmed');
      if (confirmed) {
        setPlanId(confirmed.id);
        return api.get<any>(`/api/shopping/${confirmed.id}`);
      }
    }).then((data) => {
      if (data) setGrouped(data.grouped || {});
    }).catch(() => {}).finally(() => setLoading(false));
  }, []));

  function openModal(item: Item, sectionTitle: string) {
    setModalItem({ ...item, sectionTitle });
    setName(item.name);
    setQuantity(item.quantity?.toString() || '');
    setUnit(item.unit || 'pcs');
    setCategory(guessCategory(sectionTitle));
    setExpiry('');
  }

  function closeModal() {
    setModalItem(null);
    setAllergyWarning(null);
  }

  async function confirmAdd() {
    if (!planId || !modalItem) return;
    setSaving(true);
    try {
      const result = await api.post<any>('/api/fridge/add', {
        product_name: name.trim(),
        category,
        quantity: parseFloat(quantity) || 1,
        unit,
        expiry_date: expiry || null,
      });

      if (result.allergy_warning?.triggered) {
        setAllergyWarning(result.allergy_warning);
        return;
      }

      await markChecked(modalItem.name);
      closeModal();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  async function markChecked(itemName: string) {
    if (!planId) return;
    await api.patch(`/api/shopping/${planId}/item`, { item_name: itemName, checked: true }).catch(() => {});
    setGrouped((prev) => {
      const next = { ...prev };
      for (const cat of Object.keys(next)) {
        next[cat] = next[cat].map((i) => i.name === itemName ? { ...i, checked: true } : i);
      }
      return next;
    });
  }

  const sections = Object.entries(grouped)
    .filter(([, items]) => items.length > 0)
    .map(([cat, items]) => ({ title: cat.replace('_', ' ').toUpperCase(), data: items }));

  if (loading) return <View style={styles.center}><ActivityIndicator color={COLORS.primary} /></View>;

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Shopping List</Text>
      <SectionList
        sections={sections}
        keyExtractor={(i, idx) => i.name + idx}
        renderSectionHeader={({ section }) => <Text style={styles.sectionHeader}>{section.title}</Text>}
        renderItem={({ item, section }) => (
          <TouchableOpacity
            style={styles.item}
            onPress={() => !item.checked && openModal(item, section.title)}
            activeOpacity={item.checked ? 1 : 0.6}
          >
            <View style={[styles.check, item.checked && styles.checked]}>
              {item.checked && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemName, item.checked && styles.strikethrough]}>
                {item.name}
              </Text>
              {item.quantity || item.unit
                ? <Text style={styles.itemMeta}>{item.quantity}{item.unit}</Text>
                : null}
            </View>
            {item.allergen_warning && <Text style={styles.warn}>⚠</Text>}
            {!item.checked && <Text style={styles.addHint}>+ Fridge</Text>}
          </TouchableOpacity>
        )}
        contentContainerStyle={{ paddingBottom: 40 }}
        ListEmptyComponent={<Text style={styles.empty}>No shopping list yet. Confirm a meal plan first.</Text>}
      />

      {/* Add to Fridge modal */}
      <Modal visible={!!modalItem} animationType="slide" presentationStyle="pageSheet" onRequestClose={closeModal}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView style={styles.modal} contentContainerStyle={{ paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add to Fridge</Text>
              <TouchableOpacity onPress={closeModal}><Text style={styles.modalClose}>✕</Text></TouchableOpacity>
            </View>

            <Text style={styles.label}>Item name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholderTextColor={COLORS.muted}
              autoFocus
            />

            <Text style={styles.label}>Category</Text>
            <View style={styles.chips}>
              {CATEGORIES.map((c) => (
                <TouchableOpacity key={c} onPress={() => setCategory(c)} style={[styles.chip, category === c && styles.chipOn]}>
                  <Text style={[styles.chipText, category === c && styles.chipTextOn]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Quantity</Text>
            <View style={styles.row}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="decimal-pad"
                placeholder="e.g. 400"
                placeholderTextColor={COLORS.muted}
              />
              <View style={styles.unitRow}>
                {UNITS.map((u) => (
                  <TouchableOpacity key={u} onPress={() => setUnit(u)} style={[styles.unitChip, unit === u && styles.chipOn]}>
                    <Text style={[styles.chipText, unit === u && styles.chipTextOn]}>{u}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <Text style={styles.label}>Expiry date</Text>
            <DatePickerField
              value={expiry}
              onChange={setExpiry}
              placeholder="No expiry date"
              minDate={new Date()}
            />

            <TouchableOpacity
              style={[styles.confirmBtn, !name.trim() && styles.disabled]}
              onPress={confirmAdd}
              disabled={!name.trim() || saving}
            >
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.confirmText}>Add to Fridge</Text>}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>

        {allergyWarning && (
          <AllergyWarning
            visible
            allergensDetected={allergyWarning.allergens_detected}
            onConfirm={async () => {
              await markChecked(modalItem!.name);
              closeModal();
            }}
            onCancel={() => setAllergyWarning(null)}
          />
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 60 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { fontSize: 28, fontWeight: '800', color: COLORS.text, paddingHorizontal: 20, marginBottom: 16 },
  sectionHeader: { fontSize: 11, fontWeight: '700', color: COLORS.muted, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 6, letterSpacing: 1 },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: COLORS.border, marginRight: 14, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  checked: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  checkmark: { color: '#fff', fontSize: 12, fontWeight: '700' },
  itemName: { fontSize: 15, color: COLORS.text },
  itemMeta: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  strikethrough: { textDecorationLine: 'line-through', color: COLORS.muted },
  warn: { fontSize: 16, color: COLORS.warning, marginLeft: 8 },
  addHint: { fontSize: 11, color: COLORS.primary, fontWeight: '600', marginLeft: 8 },
  empty: { textAlign: 'center', color: COLORS.muted, marginTop: 60, paddingHorizontal: 40 },
  // modal
  modal: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 20, paddingTop: 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  modalClose: { fontSize: 20, color: COLORS.muted, padding: 4 },
  label: { fontSize: 11, fontWeight: '700', color: COLORS.muted, marginBottom: 6, marginTop: 16, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 14, fontSize: 15, backgroundColor: COLORS.card, color: COLORS.text },
  row: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  unitRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: COLORS.card },
  unitChip: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: COLORS.card },
  chipOn: { borderColor: COLORS.primary, backgroundColor: '#F0FAF4' },
  chipText: { fontSize: 12, color: COLORS.text },
  chipTextOn: { color: COLORS.primary, fontWeight: '600' },
  confirmBtn: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center', marginTop: 32 },
  disabled: { opacity: 0.4 },
  confirmText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
