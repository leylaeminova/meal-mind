import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { COLORS } from '../../constants';

const DIETARY_EXCLUDED_LABELS: Record<string, string> = {
  vegan:       'Fish, shellfish, meat, dairy and eggs are already excluded by your vegan diet.',
  vegetarian:  'Fish, shellfish and meat are already excluded by your vegetarian diet.',
  pescatarian: 'Meat is already excluded by your pescatarian diet.',
};

export default function AllergiesStep() {
  const params = useLocalSearchParams();
  const dietaryStyle = (params.dietary_style as string) || '';
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [custom, setCustom] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<string[]>('/api/config/allergies')
      .then((items) => setSuggestions([...new Set(items)]))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function toggle(a: string) {
    setSelected((prev) => prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]);
  }

  function handleNext() {
    router.push({
      pathname: '/(onboarding)/dislikes',
      params: { ...params, allergies: JSON.stringify(selected), custom_allergies: custom },
    });
  }

  return (
    <View style={styles.container}>
      <View style={styles.progress}><View style={[styles.bar, { width: '28%' }]} /></View>
      <Text style={styles.step}>Step 2 of 6</Text>
      <Text style={styles.title}>Allergies & Intolerances</Text>
      <Text style={styles.warning}>These are hard exclusions — you will NEVER see these ingredients.</Text>
      {DIETARY_EXCLUDED_LABELS[dietaryStyle] && (
        <View style={styles.dietBanner}>
          <Text style={styles.dietBannerText}>{DIETARY_EXCLUDED_LABELS[dietaryStyle]}</Text>
        </View>
      )}
      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 20 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.grid}>
          {suggestions.map((a) => {
            const on = selected.includes(a);
            return (
              <TouchableOpacity key={a} onPress={() => toggle(a)} style={[styles.chip, on && styles.chipOn]}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{a}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
      <TextInput
        style={styles.input}
        placeholder="Any other allergies or intolerances?"
        placeholderTextColor={COLORS.muted}
        value={custom}
        onChangeText={setCustom}
      />
      <View style={styles.row}>
        <TouchableOpacity style={styles.backBtn} onPress={router.back}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
          <Text style={styles.nextText}>Next {selected.length > 0 ? `(${selected.length})` : ''}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 56 },
  progress: { height: 4, backgroundColor: COLORS.border, marginHorizontal: 16, borderRadius: 2 },
  bar: { height: 4, backgroundColor: COLORS.primary, borderRadius: 2 },
  step: { fontSize: 12, color: COLORS.muted, textAlign: 'center', marginTop: 8 },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.text, textAlign: 'center', marginTop: 16, paddingHorizontal: 24 },
  warning: { fontSize: 13, color: COLORS.danger, textAlign: 'center', marginVertical: 8, paddingHorizontal: 24, fontWeight: '600' },
  dietBanner: { marginHorizontal: 16, marginBottom: 4, backgroundColor: '#F0FAF4', borderRadius: 10, padding: 10, borderLeftWidth: 3, borderLeftColor: COLORS.primary },
  dietBannerText: { fontSize: 12, color: COLORS.primary, lineHeight: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', padding: 16, gap: 8 },
  chip: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: COLORS.card },
  chipOn: { borderColor: COLORS.danger, backgroundColor: '#FFF5F5' },
  chipText: { fontSize: 13, color: COLORS.text },
  chipTextOn: { color: COLORS.danger, fontWeight: '600' },
  input: { marginHorizontal: 16, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 14, fontSize: 14, backgroundColor: COLORS.card, color: COLORS.text, marginBottom: 12 },
  row: { flexDirection: 'row', gap: 12, marginHorizontal: 16, marginBottom: 32 },
  backBtn: { flex: 1, borderWidth: 2, borderColor: COLORS.border, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  backText: { color: COLORS.text, fontWeight: '600', fontSize: 16 },
  nextBtn: { flex: 2, backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  nextText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
