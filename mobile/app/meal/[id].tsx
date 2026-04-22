import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { COLORS } from '../../constants';

export default function MealDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [meal, setMeal] = useState<any>(null);
  const [steps, setSteps] = useState<any[]>([]);
  const [guideLoading, setGuideLoading] = useState(false);
  const [favourited, setFavourited] = useState(false);
  const [rating, setRating] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    api.get<any[]>('/api/meals/history').then((history: any[]) => {
      for (const plan of history) {
        const found = (plan.meal_selections || []).find((m: any) => m.id === id);
        if (found) {
          setMeal(found);
          setRating(found.rating || 0);
          setSubmitted(!!found.rating);
          setFavourited(!!found.favourited);
          break;
        }
      }
    }).catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!meal) return;
    setGuideLoading(true);
    api.get<{ steps: any[] }>(`/api/meals/${id}/guide`)
      .then((r) => setSteps(r.steps || []))
      .catch(() => {})
      .finally(() => setGuideLoading(false));
  }, [meal?.id]);

  async function submitRating(r: number) {
    setRating(r);
    await api.patch(`/api/meals/${id}/rate`, { rating: r, was_cooked: true });
    setSubmitted(true);
    setTimeout(router.back, 800);
  }

  if (!meal) return <View style={styles.center}><ActivityIndicator color={COLORS.primary} /></View>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={router.back}><Text style={styles.backText}>← Back</Text></TouchableOpacity>
        <TouchableOpacity onPress={async () => {
          const next = !favourited;
          setFavourited(next);
          await api.patch(`/api/meals/${id}/favourite`, { favourited: next });
        }}>
          <Text style={styles.favBtn}>{favourited ? '♥' : '♡'}</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.name}>{meal.meal_name}</Text>
      <View style={styles.meta}>
        <Text style={styles.metaItem}>{meal.cuisine_type}</Text>
        <Text style={styles.metaItem}>{meal.prep_time_mins} min</Text>
        <Text style={styles.metaItem}>{meal.meal_type === 'home' ? 'Home cook' : 'Order'}</Text>
      </View>

      {(meal.ingredients_needed || []).length > 0 && (
        <>
          <Text style={styles.sectionTitle}>INGREDIENTS</Text>
          {meal.ingredients_needed.map((ing: any, i: number) => (
            <Text key={i} style={styles.ingredient}>• {ing.name} — {ing.quantity}{ing.unit}</Text>
          ))}
        </>
      )}

      <Text style={styles.sectionTitle}>PREPARATION</Text>
      {guideLoading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 12 }} />
      ) : steps.length > 0 ? (
        steps.map((s: any) => (
          <View key={s.step} style={styles.step}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>{s.step}</Text></View>
            <Text style={styles.stepText}>{s.instruction}</Text>
          </View>
        ))
      ) : (
        <Text style={styles.noGuide}>No guide available.</Text>
      )}

      {!submitted && (
        <>
          <Text style={styles.sectionTitle}>HOW WAS IT?</Text>
          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((r) => (
              <TouchableOpacity key={r} onPress={() => submitRating(r)}>
                <Text style={[styles.star, r <= rating && styles.starOn]}>{r <= rating ? '★' : '☆'}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}
      {submitted && <Text style={styles.thanks}>Thanks for the rating! 🎉</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 60, paddingHorizontal: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  backText: { color: COLORS.primary, fontWeight: '600', fontSize: 15 },
  favBtn: { fontSize: 28, color: COLORS.danger },
  name: { fontSize: 26, fontWeight: '800', color: COLORS.text, marginBottom: 12 },
  meta: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  metaItem: { backgroundColor: '#E8F5E9', color: COLORS.primary, fontSize: 12, fontWeight: '500', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: COLORS.muted, letterSpacing: 1, marginTop: 20, marginBottom: 10 },
  ingredient: { fontSize: 15, color: COLORS.text, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  stars: { flexDirection: 'row', gap: 12, marginTop: 8 },
  star: { fontSize: 36, color: COLORS.border },
  starOn: { color: '#F6AD55' },
  step: { flexDirection: 'row', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border, alignItems: 'flex-start' },
  stepNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stepNumText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  stepText: { flex: 1, fontSize: 15, color: COLORS.text, lineHeight: 22 },
  noGuide: { fontSize: 13, color: COLORS.muted, fontStyle: 'italic', paddingVertical: 8 },
  thanks: { fontSize: 18, color: COLORS.primary, fontWeight: '600', textAlign: 'center', marginTop: 20 },
});
