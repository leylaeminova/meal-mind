import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { COOKING_TIME_OPTIONS, WEEKEND_COOKING_TIME_OPTIONS, SKILL_LEVELS, COLORS } from '../../constants';

export default function CookingStep() {
  const params = useLocalSearchParams();
  const [weekdayTime, setWeekdayTime] = useState(30);
  const [weekendTime, setWeekendTime] = useState(60);
  const [skill, setSkill] = useState('intermediate');
  const [equipment, setEquipment] = useState<string[]>([]);
  const [equipmentOptions, setEquipmentOptions] = useState<string[]>([]);
  const [loadingEquipment, setLoadingEquipment] = useState(true);

  useEffect(() => {
    api.get<string[]>('/api/config/kitchen_equipment')
      .then((items) => {
        const unique = [...new Set(items)];
        setEquipmentOptions(unique);
        setEquipment(unique.filter((e) => e === 'Hob' || e === 'Oven'));
      })
      .catch(() => {})
      .finally(() => setLoadingEquipment(false));
  }, []);

  function toggleEquipment(item: string) {
    setEquipment((prev) => prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]);
  }

  function handleNext() {
    router.push({
      pathname: '/(onboarding)/nutrition',
      params: {
        ...params,
        cooking_time_weekday: weekdayTime,
        cooking_time_weekend: weekendTime,
        skill_level: skill,
        kitchen_equipment: JSON.stringify(equipment),
      },
    });
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={styles.progress}><View style={[styles.bar, { width: '57%' }]} /></View>
      <Text style={styles.step}>Step 4 of 6</Text>
      <Text style={styles.title}>Cooking Habits</Text>

      <Text style={styles.label}>Weekday cooking time</Text>
      <View style={styles.options}>
        {COOKING_TIME_OPTIONS.map((t) => (
          <TouchableOpacity key={t} style={[styles.opt, weekdayTime === t && styles.optOn]} onPress={() => setWeekdayTime(t)}>
            <Text style={[styles.optText, weekdayTime === t && styles.optTextOn]}>{t}m</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Weekend cooking time</Text>
      <View style={styles.options}>
        {WEEKEND_COOKING_TIME_OPTIONS.map((t) => (
          <TouchableOpacity key={t} style={[styles.opt, weekendTime === t && styles.optOn]} onPress={() => setWeekendTime(t)}>
            <Text style={[styles.optText, weekendTime === t && styles.optTextOn]}>{t === 120 ? '2h' : t + 'm'}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Skill level</Text>
      <View style={styles.options}>
        {SKILL_LEVELS.map((s) => (
          <TouchableOpacity key={s} style={[styles.opt, skill === s && styles.optOn, { paddingHorizontal: 20 }]} onPress={() => setSkill(s)}>
            <Text style={[styles.optText, skill === s && styles.optTextOn]}>{s.charAt(0).toUpperCase() + s.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Kitchen equipment</Text>
      {loadingEquipment ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginLeft: 16, marginTop: 8 }} />
      ) : (
        <View style={styles.options}>
          {equipmentOptions.map((e) => (
            <TouchableOpacity key={e} style={[styles.opt, equipment.includes(e) && styles.optOn]} onPress={() => toggleEquipment(e)}>
              <Text style={[styles.optText, equipment.includes(e) && styles.optTextOn]}>{e}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.row}>
        <TouchableOpacity style={styles.backBtn} onPress={router.back}><Text style={styles.backText}>Back</Text></TouchableOpacity>
        <TouchableOpacity style={styles.nextBtn} onPress={handleNext}><Text style={styles.nextText}>Next</Text></TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 56 },
  progress: { height: 4, backgroundColor: COLORS.border, marginHorizontal: 16, borderRadius: 2 },
  bar: { height: 4, backgroundColor: COLORS.primary, borderRadius: 2 },
  step: { fontSize: 12, color: COLORS.muted, textAlign: 'center', marginTop: 8 },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.text, textAlign: 'center', marginTop: 16, paddingHorizontal: 24, marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginHorizontal: 16, marginTop: 16, marginBottom: 8 },
  options: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: 16, gap: 8 },
  opt: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: COLORS.card },
  optOn: { borderColor: COLORS.primary, backgroundColor: '#F0FAF4' },
  optText: { fontSize: 13, color: COLORS.text },
  optTextOn: { color: COLORS.primary, fontWeight: '600' },
  stepper: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, gap: 20 },
  stepBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.card, borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 20, color: COLORS.primary },
  stepValue: { fontSize: 20, fontWeight: '700', color: COLORS.text, minWidth: 30, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12, marginHorizontal: 16, marginTop: 32 },
  backBtn: { flex: 1, borderWidth: 2, borderColor: COLORS.border, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  backText: { color: COLORS.text, fontWeight: '600', fontSize: 16 },
  nextBtn: { flex: 2, backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  nextText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
