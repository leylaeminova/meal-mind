import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { DietCard } from '../../components/DietCard';
import { DIETARY_STYLES, COLORS } from '../../constants';

export default function DietStep() {
  const [selected, setSelected] = useState('');
  const [customNote, setCustomNote] = useState('');

  function handleNext() {
    if (!selected) return;
    // Store in global state / context (simplified: pass as param)
    router.push({ pathname: '/(onboarding)/allergies', params: { dietary_style: selected, custom_diet_note: customNote } });
  }

  return (
    <View style={styles.container}>
      <View style={styles.progress}>
        <View style={[styles.progressBar, { width: '14%' }]} />
      </View>
      <Text style={styles.step}>Step 1 of 7</Text>
      <Text style={styles.title}>What's your dietary style?</Text>
      <Text style={styles.subtitle}>This shapes every meal suggestion we make for you.</Text>
      <ScrollView contentContainerStyle={styles.grid}>
        {DIETARY_STYLES.map((d) => (
          <DietCard
            key={d.id}
            {...d}
            selected={selected === d.id}
            onPress={() => setSelected(d.id)}
          />
        ))}
      </ScrollView>
      {selected === 'custom' && (
        <TextInput
          style={styles.customInput}
          placeholder="Describe your diet in your own words..."
          value={customNote}
          onChangeText={setCustomNote}
          multiline
        />
      )}
      <TouchableOpacity
        style={[styles.nextBtn, !selected && styles.disabled]}
        onPress={handleNext}
        disabled={!selected}
      >
        <Text style={styles.nextText}>Next</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 56 },
  progress: { height: 4, backgroundColor: COLORS.border, marginHorizontal: 16, borderRadius: 2 },
  progressBar: { height: 4, backgroundColor: COLORS.primary, borderRadius: 2 },
  step: { fontSize: 12, color: COLORS.muted, textAlign: 'center', marginTop: 8 },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.text, textAlign: 'center', marginTop: 16, paddingHorizontal: 24 },
  subtitle: { fontSize: 14, color: COLORS.muted, textAlign: 'center', marginTop: 6, marginBottom: 16, paddingHorizontal: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, paddingBottom: 16 },
  customInput: {
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 14,
    fontSize: 14,
    backgroundColor: COLORS.card,
    minHeight: 80,
    marginBottom: 12,
  },
  nextBtn: { backgroundColor: COLORS.primary, borderRadius: 14, marginHorizontal: 16, marginBottom: 32, paddingVertical: 18, alignItems: 'center' },
  disabled: { opacity: 0.4 },
  nextText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
