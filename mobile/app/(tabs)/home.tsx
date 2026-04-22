import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useState, useCallback } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { OfflineBanner } from '../../components/OfflineBanner';
import { api } from '../../services/api';
import { completenessScore } from '../../services/profile';
import { COLORS, DAYS_OF_WEEK } from '../../constants';

interface Meal { id: string; meal_name: string; assigned_day: string; meal_type: string; cuisine_type: string; favourited?: boolean }

function getMonday(offset = 0): string {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) + offset * 7;
  const mon = new Date(d);
  mon.setDate(diff);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${mon.getFullYear()}-${pad(mon.getMonth() + 1)}-${pad(mon.getDate())}`;
}

function weekLabel(offset: number): string {
  if (offset === 0) return 'This Week';
  if (offset === 1) return 'Next Week';
  return `In ${offset} Weeks`;
}

const MAX_FUTURE_WEEKS = 4;

export default function Home() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [plansByWeek, setPlansByWeek] = useState<Record<string, any>>({});
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);

  const weekStart = getMonday(weekOffset);
  const plan = plansByWeek[weekStart] ?? null;

  useFocusEffect(useCallback(() => {
    setPageLoading(true);
    Promise.all([
      api.get<any>('/api/profile').then(setProfile).catch(() => {}),
      api.get<any>('/api/meals/history').then((h: any[]) => {
        const byWeek: Record<string, any> = {};
        h.forEach((p) => {
          if (p.week_start) byWeek[p.week_start.slice(0, 10)] = p;
        });
        setPlansByWeek(byWeek);
      }).catch(() => {}),
    ]).finally(() => setPageLoading(false));
  }, []));

  async function generateMeals() {
    setLoading(true);
    try {
      const res = await api.post<any>('/api/meals/suggest', { week_start: weekStart, force_refresh: !!plan });
      if (res.job_id) {
        router.push(`/suggest?week_start=${weekStart}&job_id=${res.job_id}`);
      } else {
        // Cache hit — suggestions returned immediately
        router.push(`/suggest?week_start=${weekStart}&plan_id=${res.plan_id}`);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const score = profile ? completenessScore(profile) : 0;
  const meals: Meal[] = plan?.meal_selections || [];

  if (pageLoading) return (
    <View style={[styles.container, styles.center]}>
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );

  return (
    <View style={styles.container}>
      <OfflineBanner />

      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={() => setWeekOffset((o) => Math.max(0, o - 1))}
          disabled={weekOffset === 0}
          style={styles.navBtn}
        >
          <Text style={[styles.navArrow, weekOffset === 0 && styles.navArrowDisabled]}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.header}>{weekLabel(weekOffset)}</Text>
          <Text style={styles.subheader}>{weekStart}</Text>
        </View>

        <TouchableOpacity
          onPress={() => setWeekOffset((o) => Math.min(MAX_FUTURE_WEEKS, o + 1))}
          disabled={weekOffset === MAX_FUTURE_WEEKS}
          style={styles.navBtn}
        >
          <Text style={[styles.navArrow, weekOffset === MAX_FUTURE_WEEKS && styles.navArrowDisabled]}>›</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.historyRow} onPress={() => router.push('/history')}>
        <Text style={styles.historyLink}>View history →</Text>
      </TouchableOpacity>

      {score < 45 && profile && weekOffset === 0 && (
        <TouchableOpacity style={styles.nudge} onPress={() => router.push('/(tabs)/settings')}>
          <Text style={styles.nudgeText}>Complete your profile for better suggestions →</Text>
        </TouchableOpacity>
      )}
      {profile?.regenerate_required && weekOffset === 0 && (
        <TouchableOpacity style={styles.regenerateBanner} onPress={generateMeals}>
          <Text style={styles.regenerateText}>Your preferences changed — tap to refresh your meals</Text>
        </TouchableOpacity>
      )}

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {DAYS_OF_WEEK.map((day, i) => {
          const slotDate = new Date(weekStart + 'T12:00:00');
          slotDate.setDate(slotDate.getDate() + i);
          const pad = (n: number) => String(n).padStart(2, '0');
          const slotStr = `${slotDate.getFullYear()}-${pad(slotDate.getMonth() + 1)}-${pad(slotDate.getDate())}`;
          const meal = meals.find((m) => m.assigned_day?.slice(0, 10) === slotStr);
          return (
            <View key={day.id} style={styles.dayRow}>
              <Text style={styles.dayLabel}>{day.label}</Text>
              {meal ? (
                <TouchableOpacity style={styles.mealPill} onPress={() => router.push(`/meal/${meal.id}`)}>
                  <View style={styles.mealPillRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.mealName}>{meal.meal_name}</Text>
                      <Text style={styles.mealMeta}>{meal.cuisine_type} · {meal.meal_type}</Text>
                    </View>
                    {meal.favourited && <Text style={styles.favIcon}>♥</Text>}
                  </View>
                </TouchableOpacity>
              ) : (
                <Text style={styles.empty}>—</Text>
              )}
            </View>
          );
        })}
      </ScrollView>

      <TouchableOpacity style={styles.generateBtn} onPress={generateMeals} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : (
          <Text style={styles.generateText}>
            {plan ? `↺ Regenerate ${weekLabel(weekOffset)}` : `Generate ${weekLabel(weekOffset)}`}
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 60 },
  center: { justifyContent: 'center', alignItems: 'center' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, marginBottom: 2 },
  headerCenter: { alignItems: 'center' },
  navBtn: { padding: 12 },
  navArrow: { fontSize: 32, color: COLORS.text, fontWeight: '300' },
  navArrowDisabled: { color: COLORS.border },
  header: { fontSize: 22, fontWeight: '800', color: COLORS.text, textAlign: 'center' },
  subheader: { fontSize: 12, color: COLORS.muted, textAlign: 'center' },
  historyRow: { alignItems: 'flex-end', paddingHorizontal: 20, marginBottom: 8 },
  historyLink: { fontSize: 13, color: COLORS.primary, fontWeight: '600' },
  nudge: { backgroundColor: '#FFF9C4', marginHorizontal: 16, borderRadius: 10, padding: 12, marginBottom: 12 },
  nudgeText: { fontSize: 13, color: '#5D4037', fontWeight: '500' },
  regenerateBanner: { backgroundColor: '#E3F2FD', marginHorizontal: 16, borderRadius: 10, padding: 12, marginBottom: 12 },
  regenerateText: { fontSize: 13, color: '#1565C0', fontWeight: '500' },
  dayRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  dayLabel: { width: 36, fontSize: 13, fontWeight: '700', color: COLORS.muted },
  mealPill: { flex: 1, backgroundColor: COLORS.card, borderRadius: 8, padding: 12, marginLeft: 12 },
  mealPillRow: { flexDirection: 'row', alignItems: 'center' },
  mealName: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  mealMeta: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  favIcon: { fontSize: 14, color: COLORS.danger, marginLeft: 6 },
  empty: { flex: 1, fontSize: 16, color: COLORS.border, marginLeft: 20 },
  generateBtn: { position: 'absolute', bottom: 24, left: 20, right: 20, backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  generateText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
