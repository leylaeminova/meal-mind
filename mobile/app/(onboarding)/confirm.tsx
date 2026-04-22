import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { COLORS } from '../../constants';

export default function ConfirmStep() {
  const params = useLocalSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const profile = {
    dietary_style: params.dietary_style as string,
    custom_diet_note: params.custom_diet_note as string,
    allergies: JSON.parse((params.allergies as string) || '[]'),
    custom_allergies: params.custom_allergies ? [(params.custom_allergies as string)] : [],
    disliked_ingredients: JSON.parse((params.disliked_ingredients as string) || '[]'),
    cooking_time_weekday: Number(params.cooking_time_weekday) || 30,
    cooking_time_weekend: Number(params.cooking_time_weekend) || 60,
    skill_level: params.skill_level as string || 'intermediate',
    kitchen_equipment: JSON.parse((params.kitchen_equipment as string) || '[]'),
    nutritional_goals: JSON.parse((params.nutritional_goals as string) || '[]'),
  };

  async function handleConfirm() {
    setLoading(true);
    setError('');
    try {
      await api.post('/api/profile', profile);
      router.replace('/(tabs)/home');
    } catch (e: any) {
      setError(e.message || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.progress}><View style={[styles.bar, { width: '100%' }]} /></View>
      <Text style={styles.step}>Step 6 of 6</Text>
      <Text style={styles.title}>Confirm Your Profile</Text>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}>
        <Row label="Diet" value={profile.dietary_style} onEdit={() => router.push('/(onboarding)/diet')} />
        <Row label="Allergies" value={profile.allergies.join(', ') || 'None'} onEdit={() => router.push('/(onboarding)/allergies')} />
        <Row label="Dislikes" value={profile.disliked_ingredients.join(', ') || 'None'} onEdit={() => router.push('/(onboarding)/dislikes')} />
        <Row label="Weekday time" value={`${profile.cooking_time_weekday} min`} onEdit={() => router.push('/(onboarding)/cooking')} />
        <Row label="Skill" value={profile.skill_level} onEdit={() => router.push('/(onboarding)/cooking')} />
        <Row label="Equipment" value={profile.kitchen_equipment.join(', ') || 'None'} onEdit={() => router.push('/(onboarding)/cooking')} />
        <Row label="Goals" value={profile.nutritional_goals.join(', ') || 'None'} onEdit={() => router.push('/(onboarding)/nutrition')} />
      </ScrollView>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.confirmText}>Start Meal Planning →</Text>}
      </TouchableOpacity>
    </View>
  );
}

function Row({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) {
  return (
    <View style={rowStyles.row}>
      <View style={{ flex: 1 }}>
        <Text style={rowStyles.label}>{label}</Text>
        <Text style={rowStyles.value}>{value}</Text>
      </View>
      <TouchableOpacity onPress={onEdit}><Text style={rowStyles.edit}>Edit</Text></TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 56 },
  progress: { height: 4, backgroundColor: COLORS.border, marginHorizontal: 16, borderRadius: 2 },
  bar: { height: 4, backgroundColor: COLORS.primary, borderRadius: 2 },
  step: { fontSize: 12, color: COLORS.muted, textAlign: 'center', marginTop: 8 },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.text, textAlign: 'center', marginTop: 16, marginBottom: 20 },
  error: { color: COLORS.danger, textAlign: 'center', marginHorizontal: 16, marginBottom: 8 },
  confirmBtn: { backgroundColor: COLORS.primary, borderRadius: 14, marginHorizontal: 16, marginBottom: 32, paddingVertical: 18, alignItems: 'center' },
  confirmText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});

const rowStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 10, padding: 14, marginVertical: 4 },
  label: { fontSize: 11, color: COLORS.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  value: { fontSize: 14, color: COLORS.text, marginTop: 2, fontWeight: '500' },
  edit: { color: COLORS.primary, fontWeight: '600', fontSize: 14 },
});
