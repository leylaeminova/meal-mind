import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { COLORS } from '../../constants';

interface Restaurant { name: string; cuisine: string; delivery_url?: string }

export default function RestaurantsStep() {
  const params = useLocalSearchParams();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [name, setName] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [url, setUrl] = useState('');
  const [cuisineTypes, setCuisineTypes] = useState<string[]>([]);
  const [loadingCuisines, setLoadingCuisines] = useState(true);
  const cuisineRef = useRef<TextInput>(null);

  useEffect(() => {
    api.get<string[]>('/api/config/cuisine_types')
      .then((items) => setCuisineTypes([...new Set(items)]))
      .catch(() => {})
      .finally(() => setLoadingCuisines(false));
  }, []);

  function addRestaurant() {
    if (!name.trim() || !cuisine.trim() || restaurants.length >= 10) return;
    setRestaurants([...restaurants, { name: name.trim(), cuisine: cuisine.trim(), delivery_url: url.trim() || undefined }]);
    setName(''); setCuisine(''); setUrl('');
  }

  function remove(i: number) {
    setRestaurants(restaurants.filter((_, idx) => idx !== i));
  }

  function handleNext() {
    router.push({
      pathname: '/(onboarding)/confirm',
      params: { ...params, favourite_restaurants: JSON.stringify(restaurants) },
    });
  }

  return (
    <View style={styles.container}>
      <View style={styles.progress}><View style={[styles.bar, { width: '85%' }]} /></View>
      <Text style={styles.step}>Step 6 of 7</Text>
      <Text style={styles.title}>Favourite Restaurants</Text>
      <Text style={styles.subtitle}>For order nights — up to 10. Skip if none.</Text>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 16 }}>
        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Restaurant name"
            placeholderTextColor={COLORS.muted}
            value={name}
            onChangeText={setName}
            returnKeyType="next"
            onSubmitEditing={() => cuisineRef.current?.focus()}
          />

          <TextInput
            ref={cuisineRef}
            style={styles.input}
            placeholder="Cuisine type"
            placeholderTextColor={COLORS.muted}
            value={cuisine}
            onChangeText={setCuisine}
            returnKeyType="next"
          />

          {loadingCuisines ? (
            <ActivityIndicator color={COLORS.primary} style={{ alignSelf: 'flex-start' }} />
          ) : (
            <View style={styles.chips}>
              {cuisineTypes.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.chip, cuisine === c && styles.chipOn]}
                  onPress={() => setCuisine(c)}
                >
                  <Text style={[styles.chipText, cuisine === c && styles.chipTextOn]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <TextInput
            style={styles.input}
            placeholder="Delivery URL (optional)"
            placeholderTextColor={COLORS.muted}
            value={url}
            onChangeText={setUrl}
            keyboardType="url"
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={addRestaurant}
          />

          <TouchableOpacity
            style={[styles.addBtn, (!name.trim() || !cuisine.trim()) && styles.disabled]}
            onPress={addRestaurant}
            disabled={!name.trim() || !cuisine.trim()}
          >
            <Text style={styles.addText}>Add Restaurant</Text>
          </TouchableOpacity>
        </View>

        {restaurants.map((r, i) => (
          <View key={i} style={styles.restaurantRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rName}>{r.name}</Text>
              <Text style={styles.rCuisine}>{r.cuisine}</Text>
            </View>
            <TouchableOpacity onPress={() => remove(i)}><Text style={styles.remove}>✕</Text></TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      <View style={styles.row}>
        <TouchableOpacity style={styles.backBtn} onPress={router.back}><Text style={styles.backText}>Back</Text></TouchableOpacity>
        <TouchableOpacity style={styles.nextBtn} onPress={handleNext}><Text style={styles.nextText}>Next</Text></TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 56 },
  progress: { height: 4, backgroundColor: COLORS.border, marginHorizontal: 16, borderRadius: 2 },
  bar: { height: 4, backgroundColor: COLORS.primary, borderRadius: 2 },
  step: { fontSize: 12, color: COLORS.muted, textAlign: 'center', marginTop: 8 },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.text, textAlign: 'center', marginTop: 16 },
  subtitle: { fontSize: 14, color: COLORS.muted, textAlign: 'center', marginTop: 6, marginBottom: 8 },
  form: { padding: 16, gap: 8 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 14, fontSize: 14, backgroundColor: COLORS.card, color: COLORS.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: COLORS.card },
  chipOn: { borderColor: COLORS.primary, backgroundColor: '#F0FAF4' },
  chipText: { fontSize: 12, color: COLORS.text },
  chipTextOn: { color: COLORS.primary, fontWeight: '600' },
  addBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  disabled: { opacity: 0.4 },
  addText: { color: '#fff', fontWeight: '700' },
  restaurantRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, marginHorizontal: 16, marginVertical: 4, borderRadius: 10, padding: 14 },
  rName: { fontSize: 15, fontWeight: '500', color: COLORS.text },
  rCuisine: { fontSize: 12, color: COLORS.muted },
  remove: { fontSize: 16, color: COLORS.danger, padding: 4 },
  row: { flexDirection: 'row', gap: 12, marginHorizontal: 16, marginBottom: 32, marginTop: 8 },
  backBtn: { flex: 1, borderWidth: 2, borderColor: COLORS.border, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  backText: { color: COLORS.text, fontWeight: '600', fontSize: 16 },
  nextBtn: { flex: 2, backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  nextText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
