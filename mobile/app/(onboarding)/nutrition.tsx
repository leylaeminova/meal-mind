import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { COLORS } from '../../constants';

export default function NutritionStep() {
  const params = useLocalSearchParams();
  const [goals, setGoals] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<string[]>('/api/config/nutritional_goals')
      .then((items) => setGoals([...new Set(items)]))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function toggle(g: string) {
    setSelected((prev) => prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]);
  }

  function handleNext(skip = false) {
    router.push({
      pathname: '/(onboarding)/confirm',
      params: { ...params, nutritional_goals: skip ? '[]' : JSON.stringify(selected) },
    });
  }

  return (
    <View style={styles.container}>
      <View style={styles.progress}><View style={[styles.bar, { width: '83%' }]} /></View>
      <Text style={styles.step}>Step 5 of 6</Text>
      <Text style={styles.title}>Nutritional Goals</Text>
      <Text style={styles.subtitle}>Optional — skip if you just want balanced meals.</Text>
      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 20 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.grid}>
          {goals.map((g) => {
            const on = selected.includes(g);
            return (
              <TouchableOpacity key={g} onPress={() => toggle(g)} style={[styles.chip, on && styles.chipOn]}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{g}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
      <View style={styles.row}>
        <TouchableOpacity style={styles.backBtn} onPress={router.back}><Text style={styles.backText}>Back</Text></TouchableOpacity>
        <TouchableOpacity style={styles.skipBtn} onPress={() => handleNext(true)}><Text style={styles.skipText}>Skip</Text></TouchableOpacity>
        <TouchableOpacity style={styles.nextBtn} onPress={() => handleNext(false)}><Text style={styles.nextText}>Next</Text></TouchableOpacity>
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
  subtitle: { fontSize: 14, color: COLORS.muted, textAlign: 'center', marginTop: 6, marginBottom: 16, paddingHorizontal: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', padding: 16, gap: 10 },
  chip: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10, backgroundColor: COLORS.card },
  chipOn: { borderColor: COLORS.primary, backgroundColor: '#F0FAF4' },
  chipText: { fontSize: 14, color: COLORS.text },
  chipTextOn: { color: COLORS.primary, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 8, marginHorizontal: 16, marginBottom: 32 },
  backBtn: { flex: 1, borderWidth: 2, borderColor: COLORS.border, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  backText: { color: COLORS.text, fontWeight: '600', fontSize: 15 },
  skipBtn: { flex: 1, borderWidth: 2, borderColor: COLORS.border, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  skipText: { color: COLORS.muted, fontWeight: '600', fontSize: 15 },
  nextBtn: { flex: 2, backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  nextText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
