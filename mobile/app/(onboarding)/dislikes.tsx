import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { COLORS } from '../../constants';

const DIETARY_IMPLIED: Record<string, string[]> = {
  vegan:       ['meat', 'fish', 'seafood', 'shellfish', 'dairy', 'milk', 'cheese', 'butter', 'cream', 'eggs', 'honey', 'gelatin', 'lard', 'anchovies'],
  vegetarian:  ['meat', 'beef', 'pork', 'chicken', 'lamb', 'fish', 'seafood', 'shellfish', 'gelatin', 'lard', 'anchovies'],
  pescatarian: ['meat', 'beef', 'pork', 'chicken', 'lamb', 'lard'],
  flexitarian: [],
  omnivore:    [],
};

const DIET_LABELS: Record<string, string> = {
  vegan: 'Vegan', vegetarian: 'Vegetarian', pescatarian: 'Pescatarian',
  flexitarian: 'Flexitarian', omnivore: 'Omnivore',
};

export default function DislikesStep() {
  const params = useLocalSearchParams();
  const dietaryStyle = (params.dietary_style as string) || '';
  const impliedExclusions = DIETARY_IMPLIED[dietaryStyle] || [];

  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [effectiveDiet, setEffectiveDiet] = useState(dietaryStyle);

  useEffect(() => {
    const fetchData = async () => {
      let diet = dietaryStyle;
      if (!diet) {
        // Editing from settings — fetch current profile
        try {
          const profile = await api.get<any>('/api/profile');
          diet = profile.dietary_style || '';
          if (profile.disliked_ingredients?.length) setSelected(profile.disliked_ingredients);
          setEffectiveDiet(diet);
        } catch {}
      }
      const excluded = DIETARY_IMPLIED[diet] || [];
      try {
        const items = await api.get<string[]>('/api/config/common_ingredients');
        const filtered = items.filter((i) => !excluded.includes(i.toLowerCase()));
        setSuggestions([...new Set(filtered)]);
      } catch {}
      setLoading(false);
    };
    fetchData();
  }, []);

  function toggle(item: string) {
    setSelected((prev) => prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]);
  }

  function addCustom() {
    const t = input.trim().toLowerCase();
    if (t && !selected.includes(t)) setSelected([...selected, t]);
    setInput('');
  }

  function handleNext() {
    router.push({
      pathname: '/(onboarding)/cooking',
      params: { ...params, disliked_ingredients: JSON.stringify(selected) },
    });
  }

  return (
    <View style={styles.container}>
      <View style={styles.progress}><View style={[styles.bar, { width: '43%' }]} /></View>
      <Text style={styles.step}>Step 3 of 6</Text>
      <Text style={styles.title}>Ingredient Dislikes</Text>
      <Text style={styles.subtitle}>Soft preferences — we'll avoid these where possible.</Text>

      {(DIETARY_IMPLIED[effectiveDiet] || []).length > 0 && (
        <View style={styles.impliedBanner}>
          <Text style={styles.impliedTitle}>Already excluded by {DIET_LABELS[effectiveDiet] || 'your diet'}</Text>
          <Text style={styles.impliedList}>{(DIETARY_IMPLIED[effectiveDiet] || []).join(', ')}</Text>
        </View>
      )}

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Add custom ingredient..."
          placeholderTextColor={COLORS.muted}
          value={input}
          onChangeText={setInput}
          onSubmitEditing={addCustom}
          returnKeyType="done"
        />
        <TouchableOpacity style={styles.addBtn} onPress={addCustom}>
          <Text style={styles.addText}>Add</Text>
        </TouchableOpacity>
      </View>

      {selected.length > 0 && (
        <View style={styles.selectedRow}>
          {selected.map((t) => (
            <TouchableOpacity key={t} onPress={() => toggle(t)} style={styles.selectedChip}>
              <Text style={styles.selectedText}>{t} ✕</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <Text style={styles.sectionLabel}>COMMON INGREDIENTS</Text>
      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 20 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.grid}>
          {suggestions.map((item) => {
            const on = selected.includes(item);
            return (
              <TouchableOpacity key={item} onPress={() => toggle(item)} style={[styles.chip, on && styles.chipOn]}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{item}{on ? ' ✕' : ''}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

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
  subtitle: { fontSize: 14, color: COLORS.muted, textAlign: 'center', marginTop: 6, marginBottom: 12, paddingHorizontal: 24 },
  inputRow: { flexDirection: 'row', marginHorizontal: 16, gap: 8, marginBottom: 8 },
  input: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 14, fontSize: 14, backgroundColor: COLORS.card, color: COLORS.text },
  addBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 20, justifyContent: 'center' },
  addText: { color: '#fff', fontWeight: '700' },
  selectedRow: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 6, marginBottom: 8 },
  selectedChip: { backgroundColor: COLORS.primary, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  selectedText: { color: '#fff', fontWeight: '600', fontSize: 12 },
  impliedBanner: { marginHorizontal: 16, marginBottom: 12, backgroundColor: '#F0FAF4', borderRadius: 10, padding: 12, borderLeftWidth: 3, borderLeftColor: COLORS.primary },
  impliedTitle: { fontSize: 12, fontWeight: '700', color: COLORS.primary, marginBottom: 4 },
  impliedList: { fontSize: 12, color: COLORS.muted, lineHeight: 18 },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: COLORS.muted, paddingHorizontal: 16, marginBottom: 8, letterSpacing: 0.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 8, paddingBottom: 8 },
  chip: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: COLORS.card },
  chipOn: { borderColor: COLORS.primary, backgroundColor: '#E8F5E9' },
  chipText: { fontSize: 13, color: COLORS.text },
  chipTextOn: { color: COLORS.primary, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 12, marginHorizontal: 16, marginBottom: 32, marginTop: 8 },
  backBtn: { flex: 1, borderWidth: 2, borderColor: COLORS.border, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  backText: { color: COLORS.text, fontWeight: '600', fontSize: 16 },
  nextBtn: { flex: 2, backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  nextText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
