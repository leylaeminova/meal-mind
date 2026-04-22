import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal,
  ActivityIndicator, PanResponder, Animated, Platform,
} from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../services/api';
import { COLORS, DAYS_OF_WEEK } from '../constants';

const ROW_HEIGHT = 72;

function getMonday(): string {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const mon = new Date(d);
  mon.setDate(diff);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${mon.getFullYear()}-${pad(mon.getMonth() + 1)}-${pad(mon.getDate())}`;
}

function offsetDate(weekStart: string, dayIndex: number): string {
  const d = new Date(weekStart + 'T12:00:00');
  d.setDate(d.getDate() + dayIndex);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function Suggest() {
  const { week_start, job_id, plan_id: cached_plan_id } = useLocalSearchParams<{ week_start?: string; job_id?: string; plan_id?: string }>();
  const weekStart = week_start || getMonday();

  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [planId, setPlanId] = useState<string | null>(cached_plan_id || null);
  const [jobDone, setJobDone] = useState(!job_id); // if no job_id, we have cache hit
  const [confirming, setConfirming] = useState(false);
  const [assignments, setAssignments] = useState<Record<string, string | null>>({});
  const [pickingDay, setPickingDay] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // drag state
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const dragY = useRef(new Animated.Value(0)).current;
  const listTop = useRef(0);

  function applyMeals(meals: any[], done: boolean, pid: string | null) {
    setSuggestions(meals);
    if (pid) setPlanId(pid);
    if (done) setJobDone(true);
    setAssignments((prev) => {
      const next: Record<string, string | null> = {};
      DAYS_OF_WEEK.forEach((d) => { next[d.id] = prev[d.id] ?? null; });
      meals.forEach((meal: any) => {
        const day = meal.suggested_day?.toLowerCase();
        if (day && next[day] === null) next[day] = meal.name;
      });
      return next;
    });
  }

  useEffect(() => {
    if (!job_id) {
      // Cache hit — fetch suggestions from the plan directly
      if (cached_plan_id) {
        api.get<any>('/api/meals/history').then((h: any[]) => {
          const p = h.find((x: any) => x.id === cached_plan_id);
          if (p?.raw_suggestions) applyMeals(p.raw_suggestions, true, cached_plan_id);
        }).catch(console.error);
      }
      return;
    }

    // Poll job until done
    pollRef.current = setInterval(async () => {
      try {
        const job = await api.get<any>(`/api/meals/suggest/job/${job_id}`);
        applyMeals(job.meals || [], job.status === 'done', job.plan_id);
        if (job.status === 'done' || job.status === 'error') {
          clearInterval(pollRef.current!);
        }
      } catch {}
    }, 800);

    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [job_id]);

  function assignMeal(dayId: string, mealName: string | null) {
    setAssignments((prev) => {
      const next = { ...prev };
      if (mealName === null) { next[dayId] = null; return next; }
      const currentHolder = Object.keys(next).find((d) => next[d] === mealName);
      if (currentHolder) next[currentHolder] = next[dayId];
      next[dayId] = mealName;
      return next;
    });
    setPickingDay(null);
  }

  function swapByIndex(fromIdx: number, toIdx: number) {
    if (fromIdx === toIdx) return;
    const fromDay = DAYS_OF_WEEK[fromIdx].id;
    const toDay = DAYS_OF_WEEK[toIdx].id;
    setAssignments((prev) => ({
      ...prev,
      [fromDay]: prev[toDay],
      [toDay]: prev[fromDay],
    }));
  }

  function makePanResponder(rowIndex: number) {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
      onPanResponderGrant: (e) => {
        setDragIndex(rowIndex);
        setHoverIndex(rowIndex);
        dragY.setValue(rowIndex * ROW_HEIGHT);
      },
      onPanResponderMove: (_, g) => {
        const absY = rowIndex * ROW_HEIGHT + g.dy;
        dragY.setValue(absY);
        const newHover = Math.max(0, Math.min(DAYS_OF_WEEK.length - 1, Math.round(absY / ROW_HEIGHT)));
        setHoverIndex(newHover);
      },
      onPanResponderRelease: (_, g) => {
        const absY = rowIndex * ROW_HEIGHT + g.dy;
        const targetIdx = Math.max(0, Math.min(DAYS_OF_WEEK.length - 1, Math.round(absY / ROW_HEIGHT)));
        swapByIndex(rowIndex, targetIdx);
        setDragIndex(null);
        setHoverIndex(null);
      },
      onPanResponderTerminate: () => {
        setDragIndex(null);
        setHoverIndex(null);
      },
    });
  }

  // Stable pan responders per row index
  const panResponders = useRef(
    DAYS_OF_WEEK.map((_, i) => makePanResponder(i))
  ).current;

  const assignedCount = Object.values(assignments).filter(Boolean).length;

  async function confirm() {
    if (!planId || assignedCount < 4 || !jobDone) return;
    setConfirming(true);
    try {
      const selections = DAYS_OF_WEEK.flatMap((day, i) => {
        const mealName = assignments[day.id];
        if (!mealName) return [];
        const meal = suggestions.find((s) => s.name === mealName);
        return [{ ...meal, meal_name: mealName, assigned_day: offsetDate(weekStart, i) }];
      });
      await api.post('/api/meals/confirm', { plan_id: planId, selections });
      router.replace('/(tabs)/home');
    } catch (e) {
      console.error(e);
    } finally {
      setConfirming(false);
    }
  }

  // Show spinner only if no meals yet and job is running
  if (!jobDone && suggestions.length === 0) return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.loadingText}>Generating your meals…</Text>
    </View>
  );

  const draggedMealName = dragIndex !== null ? assignments[DAYS_OF_WEEK[dragIndex].id] : null;
  const draggedMeal = draggedMealName ? suggestions.find((s) => s.name === draggedMealName) : null;

  const pickingMeal = pickingDay ? assignments[pickingDay] : null;

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>✕</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.header}>Your Week</Text>
          <Text style={styles.sub}>{weekStart} · {assignedCount} of 7 days planned</Text>
        </View>
      </View>
      <Text style={styles.hint}>Hold & drag rows to reorder · Tap a row to change meal</Text>

      {!jobDone && (
        <View style={styles.generatingBanner}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.generatingText}>Generating meals… {suggestions.length} of 7</Text>
        </View>
      )}

      <View style={styles.listWrapper}>
        {DAYS_OF_WEEK.map((day, i) => {
          const mealName = assignments[day.id];
          const meal = mealName ? suggestions.find((s) => s.name === mealName) : null;
          const isDragging = dragIndex === i;
          const isHover = hoverIndex === i && dragIndex !== null && dragIndex !== i;

          return (
            <View
              key={day.id}
              style={[
                styles.dayRow,
                isDragging && styles.dayRowDragging,
                isHover && styles.dayRowHover,
              ]}
            >
              {/* Drag handle */}
              <View {...panResponders[i].panHandlers} style={styles.handle}>
                <Text style={styles.handleIcon}>⠿</Text>
              </View>

              <View style={styles.dayTag}>
                <Text style={styles.dayLabel}>{day.label}</Text>
              </View>

              <TouchableOpacity
                style={styles.mealArea}
                onPress={() => !isDragging && setPickingDay(day.id)}
                activeOpacity={0.7}
              >
                {meal ? (
                  <View style={styles.mealCell}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.mealName} numberOfLines={1}>{meal.name}</Text>
                      <View style={styles.mealMeta}>
                        <Text style={styles.metaText}>{meal.cuisine_type}</Text>
                        <Text style={styles.metaDot}>·</Text>
                        <Text style={styles.metaText}>{meal.prep_time_mins} min</Text>
                        {meal.type === 'order' && <Text style={styles.orderBadge}>Order</Text>}
                        {meal.uses_expiring && <Text style={styles.expiringBadge}>⚠</Text>}
                      </View>
                    </View>
                    <Text style={styles.editHint}>›</Text>
                  </View>
                ) : (
                  <View style={styles.emptyCell}>
                    <Text style={styles.emptyText}>Tap to assign</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          );
        })}

        {/* Floating drag card */}
        {dragIndex !== null && draggedMeal && (
          <Animated.View
            pointerEvents="none"
            style={[styles.dragCard, { transform: [{ translateY: dragY }] }]}
          >
            <View style={styles.handle}>
              <Text style={styles.handleIcon}>⠿</Text>
            </View>
            <View style={styles.dayTag}>
              <Text style={styles.dayLabel}>{DAYS_OF_WEEK[dragIndex].label}</Text>
            </View>
            <View style={styles.mealCell}>
              <Text style={[styles.mealName, { flex: 1 }]} numberOfLines={1}>{draggedMeal.name}</Text>
            </View>
          </Animated.View>
        )}
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerHint}>
          {!jobDone
            ? `Generating… ${suggestions.length} of 7 meals ready`
            : assignedCount < 4
              ? `Assign at least ${4 - assignedCount} more day${4 - assignedCount > 1 ? 's' : ''}`
              : 'Ready to confirm!'}
        </Text>
        <TouchableOpacity
          style={[styles.confirmBtn, (assignedCount < 4 || !jobDone) && styles.disabled]}
          onPress={confirm}
          disabled={assignedCount < 4 || confirming || !jobDone}
        >
          {confirming
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.confirmText}>Confirm & Build Shopping List →</Text>}
        </TouchableOpacity>
      </View>

      {/* Meal picker modal */}
      <Modal visible={!!pickingDay} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPickingDay(null)}>
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {pickingDay ? DAYS_OF_WEEK.find((d) => d.id === pickingDay)?.label : ''} — Choose a meal
            </Text>
            <TouchableOpacity onPress={() => setPickingDay(null)}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
            {pickingMeal && (
              <TouchableOpacity style={styles.clearRow} onPress={() => assignMeal(pickingDay!, null)}>
                <Text style={styles.clearRowText}>Remove meal from this day</Text>
              </TouchableOpacity>
            )}
            {suggestions.map((meal) => {
              const isHere = assignments[pickingDay!] === meal.name;
              const assignedTo = Object.keys(assignments).find((d) => assignments[d] === meal.name && d !== pickingDay);
              const assignedLabel = assignedTo ? DAYS_OF_WEEK.find((d) => d.id === assignedTo)?.label : null;
              return (
                <TouchableOpacity
                  key={meal.name}
                  style={[styles.mealOption, isHere && styles.mealOptionActive]}
                  onPress={() => assignMeal(pickingDay!, meal.name)}
                  activeOpacity={0.7}
                >
                  <View style={{ flex: 1 }}>
                    <View style={styles.mealOptionTop}>
                      <Text style={[styles.mealOptionName, isHere && styles.mealOptionNameActive]} numberOfLines={1}>
                        {meal.name}
                      </Text>
                      {isHere && <Text style={styles.checkmark}>✓</Text>}
                    </View>
                    <View style={styles.mealMeta}>
                      <Text style={styles.metaText}>{meal.cuisine_type}</Text>
                      <Text style={styles.metaDot}>·</Text>
                      <Text style={styles.metaText}>{meal.prep_time_mins} min</Text>
                      {meal.uses_expiring && <Text style={styles.expiringBadge}>⚠ Expiring</Text>}
                      {meal.type === 'order' && <Text style={styles.orderBadge}>Order</Text>}
                    </View>
                    {meal.brief_description ? (
                      <Text style={styles.mealOptionDesc} numberOfLines={2}>{meal.brief_description}</Text>
                    ) : null}
                    {assignedLabel && !isHere && (
                      <Text style={styles.assignedNote}>Currently on {assignedLabel} — will swap</Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 60 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: COLORS.muted, fontSize: 14 },

  titleRow: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 20, marginBottom: 4, gap: 12 },
  backBtn: { paddingTop: 2 },
  backText: { fontSize: 20, color: COLORS.muted },
  header: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  sub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  hint: { fontSize: 11, color: COLORS.muted, paddingHorizontal: 20, marginBottom: 4 },
  generatingBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 20, marginBottom: 8, backgroundColor: '#F0FAF4', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  generatingText: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },

  listWrapper: { flex: 1, position: 'relative' },

  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: ROW_HEIGHT,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
    backgroundColor: COLORS.background,
  },
  dayRowDragging: { opacity: 0.3 },
  dayRowHover: { backgroundColor: '#F0FAF4', borderBottomColor: COLORS.primary },

  handle: { padding: 8, justifyContent: 'center', alignItems: 'center' },
  handleIcon: { fontSize: 18, color: COLORS.border, letterSpacing: -2 },

  dayTag: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  dayLabel: { fontSize: 11, fontWeight: '700', color: COLORS.muted },

  mealArea: { flex: 1 },
  mealCell: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mealName: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  mealMeta: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2, flexWrap: 'wrap' },
  metaText: { fontSize: 11, color: COLORS.muted },
  metaDot: { fontSize: 11, color: COLORS.border },
  editHint: { fontSize: 20, color: COLORS.border },
  orderBadge: { fontSize: 10, color: '#1565C0', backgroundColor: '#E3F2FD', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 8, fontWeight: '600' },
  expiringBadge: { fontSize: 10, color: COLORS.warning },

  emptyCell: { flex: 1, height: 36, borderWidth: 1.5, borderColor: COLORS.border, borderStyle: 'dashed', borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 12, color: COLORS.muted },

  // Floating drag card
  dragCard: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    marginHorizontal: 8,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
    zIndex: 100,
  },

  footer: { backgroundColor: COLORS.background, paddingHorizontal: 20, paddingTop: 8, paddingBottom: Platform.OS === 'ios' ? 32 : 16, borderTopWidth: 1, borderTopColor: COLORS.border },
  footerHint: { fontSize: 12, color: COLORS.muted, textAlign: 'center', marginBottom: 8 },
  confirmBtn: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  disabled: { opacity: 0.4 },
  confirmText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  modal: { flex: 1, backgroundColor: COLORS.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, flex: 1 },
  modalClose: { fontSize: 20, color: COLORS.muted, padding: 4 },
  clearRow: { marginHorizontal: 16, marginVertical: 12, paddingVertical: 12, alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 10 },
  clearRowText: { fontSize: 14, color: COLORS.muted },
  mealOption: { marginHorizontal: 16, marginVertical: 5, padding: 14, backgroundColor: COLORS.card, borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border },
  mealOptionActive: { borderColor: COLORS.primary, backgroundColor: '#F0FAF4' },
  mealOptionTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  mealOptionName: { fontSize: 15, fontWeight: '600', color: COLORS.text, flex: 1 },
  mealOptionNameActive: { color: COLORS.primary },
  checkmark: { fontSize: 14, color: COLORS.primary, fontWeight: '700' },
  mealOptionDesc: { fontSize: 12, color: COLORS.muted, marginTop: 4, lineHeight: 17 },
  assignedNote: { fontSize: 11, color: COLORS.warning, marginTop: 4 },
});
