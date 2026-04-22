import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useState, useCallback } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { api } from '../services/api';
import { COLORS } from '../constants';

function formatWeek(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function weekAvgRating(selections: any[]) {
  const rated = selections.filter((m) => m.rating);
  if (!rated.length) return null;
  return (rated.reduce((s, m) => s + m.rating, 0) / rated.length).toFixed(1);
}

export default function History() {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load() {
    setLoading(true);
    setError('');
    api.get<any[]>('/api/meals/history')
      .then(setHistory)
      .catch(() => setError('Failed to load history'))
      .finally(() => setLoading(false));
  }

  useFocusEffect(useCallback(() => { load(); }, []));

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>;

  if (error) return (
    <View style={styles.center}>
      <Text style={styles.errorText}>{error}</Text>
      <TouchableOpacity onPress={load}><Text style={styles.retry}>Retry</Text></TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={router.back}><Text style={styles.back}>← Back</Text></TouchableOpacity>
        <Text style={styles.header}>Meal History</Text>
      </View>
      <FlatList
        data={history}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ paddingBottom: 40, paddingTop: 8 }}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyIcon}>🍽️</Text>
            <Text style={styles.emptyTitle}>No history yet</Text>
            <Text style={styles.emptySub}>Generate and confirm your first meal plan to see it here.</Text>
          </View>
        }
        renderItem={({ item: plan }) => {
          const meals = plan.meal_selections || [];
          const avg = weekAvgRating(meals);
          const ratedCount = meals.filter((m: any) => m.rating).length;
          return (
            <View style={styles.week}>
              <View style={styles.weekHeader}>
                <View>
                  <Text style={styles.weekLabel}>Week of {formatWeek(plan.week_start)}</Text>
                  <Text style={styles.weekMeta}>{meals.length} meals · {ratedCount} rated</Text>
                </View>
                {avg && (
                  <View style={styles.avgBadge}>
                    <Text style={styles.avgStar}>★</Text>
                    <Text style={styles.avgText}>{avg}</Text>
                  </View>
                )}
              </View>
              {meals.map((m: any) => (
                <View key={m.id} style={styles.mealRow}>
                  <View style={styles.mealLeft}>
                    {m.favourited && <Text style={styles.fav}>♥ </Text>}
                    <View style={{ flex: 1 }}>
                      <Text style={styles.mealName}>{m.meal_name}</Text>
                      {m.cuisine_type ? <Text style={styles.mealMeta}>{m.cuisine_type}{m.meal_type ? ` · ${m.meal_type === 'home' ? 'Home cook' : 'Order'}` : ''}</Text> : null}
                    </View>
                  </View>
                  <View style={styles.mealRight}>
                    {m.rating
                      ? <Text style={styles.stars}>{'★'.repeat(m.rating)}{'☆'.repeat(5 - m.rating)}</Text>
                      : <Text style={styles.unrated}>Not rated</Text>}
                    {m.skip_reason ? <Text style={styles.skip}>Skipped</Text> : null}
                  </View>
                </View>
              ))}
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 56 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 8, gap: 16 },
  back: { color: COLORS.primary, fontWeight: '600', fontSize: 15 },
  header: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  week: { marginHorizontal: 16, marginBottom: 16, backgroundColor: COLORS.card, borderRadius: 14, overflow: 'hidden' },
  weekHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  weekLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  weekMeta: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  avgBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF8E1', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, gap: 2 },
  avgStar: { fontSize: 13, color: '#F6AD55' },
  avgText: { fontSize: 13, fontWeight: '700', color: '#B7791F' },
  mealRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  mealLeft: { flex: 1, flexDirection: 'row', marginRight: 8 },
  fav: { fontSize: 12, color: COLORS.danger, marginTop: 1 },
  mealName: { fontSize: 14, fontWeight: '500', color: COLORS.text },
  mealMeta: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  mealRight: { alignItems: 'flex-end' },
  stars: { fontSize: 12, color: '#F6AD55' },
  unrated: { fontSize: 11, color: COLORS.muted, fontStyle: 'italic' },
  skip: { fontSize: 10, color: COLORS.muted, marginTop: 2 },
  emptyWrap: { alignItems: 'center', padding: 48 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  emptySub: { fontSize: 14, color: COLORS.muted, textAlign: 'center', lineHeight: 20 },
  errorText: { fontSize: 15, color: COLORS.danger, marginBottom: 12 },
  retry: { color: COLORS.primary, fontWeight: '600', fontSize: 15 },
});
