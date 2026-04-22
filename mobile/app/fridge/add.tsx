import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { AllergyWarning } from '../../components/AllergyWarning';
import { DatePickerField } from '../../components/DatePickerField';
import { COLORS } from '../../constants';

const CATEGORIES = ['produce', 'meat', 'fish', 'dairy', 'dairy_alt', 'pantry', 'frozen', 'other'];
const UNITS = ['g', 'kg', 'ml', 'L', 'pcs', 'pkg'];

export default function AddFridgeItem() {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('pantry');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('g');
  const [expiry, setExpiry] = useState('');
  const [loading, setLoading] = useState(false);
  const [allergyWarning, setAllergyWarning] = useState<{ triggered: boolean; allergens_detected: string[] } | null>(null);

  async function addItem() {
    if (!name.trim()) return;
    setLoading(true);
    try {
      const result = await api.post<any>('/api/fridge/add', {
        product_name: name.trim(),
        category,
        quantity: parseFloat(quantity) || null,
        unit,
        dietary_flags: [],
        allergen_flags: [],
        expiry_date: expiry || null,
      });
      if (result.allergy_warning?.triggered) {
        setAllergyWarning(result.allergy_warning);
      } else {
        router.back();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
        <TouchableOpacity style={styles.back} onPress={router.back}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Add to Fridge</Text>

        <Text style={styles.label}>Item name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Cherry tomatoes"
          placeholderTextColor={COLORS.muted}
          returnKeyType="next"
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
            style={[styles.input, { flex: 2 }]}
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
            placeholder="e.g. 400"
            placeholderTextColor={COLORS.muted}
          />
          <View style={[styles.unitRow, { flex: 1.2 }]}>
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
          style={[styles.addBtn, !name.trim() && styles.disabled]}
          onPress={addItem}
          disabled={!name.trim() || loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.addText}>Add to Fridge</Text>}
        </TouchableOpacity>
      </ScrollView>

      {allergyWarning && (
        <AllergyWarning
          visible={true}
          allergensDetected={allergyWarning.allergens_detected}
          onConfirm={() => { setAllergyWarning(null); router.back(); }}
          onCancel={() => setAllergyWarning(null)}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 60, paddingHorizontal: 20 },
  back: { marginBottom: 8 },
  backText: { color: COLORS.primary, fontWeight: '600', fontSize: 15 },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.text, marginBottom: 24 },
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
  addBtn: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center', marginTop: 32 },
  disabled: { opacity: 0.4 },
  addText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
