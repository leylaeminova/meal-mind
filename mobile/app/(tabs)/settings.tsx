import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, ActivityIndicator } from 'react-native';
import { useState, useCallback } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { api } from '../../services/api';
import { completenessScore } from '../../services/profile';
import { ProfileRing } from '../../components/ProfileRing';
import { signOut, claimAccount, getStoredToken, isGuestToken } from '../../services/auth';
import { COLORS } from '../../constants';

function profileSummary(key: string, profile: any): string {
  if (!profile) return '';
  switch (key) {
    case 'diet': {
      const style = profile.dietary_style;
      return style ? style.charAt(0).toUpperCase() + style.slice(1) : 'Not set';
    }
    case 'allergies': {
      const all = [...(profile.allergies || []), ...(profile.custom_allergies ? [profile.custom_allergies] : [])];
      return all.length ? all.join(', ') : 'None';
    }
    case 'dislikes':
      return (profile.disliked_ingredients || []).length
        ? profile.disliked_ingredients.join(', ')
        : 'None';
    case 'cooking':
      return profile.skill_level
        ? `${profile.skill_level} · ${profile.cooking_time_weekday ?? 30}m weekdays · ${profile.cooking_time_weekend ?? 60}m weekends`
        : 'Not set';
    case 'nutrition':
      return (profile.nutritional_goals || []).length
        ? profile.nutritional_goals.join(', ')
        : 'None';
    default: return '';
  }
}

const SECTIONS = [
  { key: 'diet', label: 'Dietary Style', route: '/(onboarding)/diet' },
  { key: 'allergies', label: 'Allergies & Intolerances', route: '/(onboarding)/allergies' },
  { key: 'dislikes', label: 'Ingredient Dislikes', route: '/(onboarding)/dislikes' },
  { key: 'cooking', label: 'Cooking Habits', route: '/(onboarding)/cooking' },
  { key: 'nutrition', label: 'Nutritional Goals', route: '/(onboarding)/nutrition' },
];

export default function Settings() {
  const [profile, setProfile] = useState<any>(null);
  const [isGuest, setIsGuest] = useState(false);

  const [claimModal, setClaimModal] = useState(false);
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [claimName, setClaimName] = useState('');
  const [claimLoading, setClaimLoading] = useState(false);
  const [claimError, setClaimError] = useState('');

  useFocusEffect(useCallback(() => {
    api.get<any>('/api/profile').then(setProfile).catch(() => {});
    getStoredToken().then((t) => { if (t) setIsGuest(isGuestToken(t)); });
  }, []));

  const score = profile ? completenessScore(profile) : 0;

  async function handleSignOut() {
    await signOut();
    router.replace('/(auth)/signin');
  }

  async function handleClaim() {
    setClaimError('');
    if (!claimEmail.trim() || !claimPassword) return setClaimError('Email and password required');
    if (claimPassword.length < 8) return setClaimError('Password must be at least 8 characters');
    setClaimLoading(true);
    try {
      await claimAccount(claimEmail.trim(), claimPassword, claimName.trim() || undefined);
      setIsGuest(false);
      setClaimModal(false);
    } catch (e: any) {
      setClaimError(e.message || 'Something went wrong');
    } finally {
      setClaimLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={styles.header}>
        <ProfileRing score={score} />
        <View style={styles.headerText}>
          <Text style={styles.name}>{profile?.display_name || 'Your Profile'}</Text>
          <Text style={styles.email}>{profile?.email || ''}</Text>
          {score < 45 && <Text style={styles.nudge}>Complete profile for better suggestions</Text>}
        </View>
      </View>

      <Text style={styles.sectionTitle}>PROFILE SETTINGS</Text>
      {SECTIONS.map((s) => {
        const summary = profileSummary(s.key, profile);
        return (
          <TouchableOpacity key={s.key} style={styles.row} onPress={() => router.push(s.route as any)}>
            <View style={styles.rowContent}>
              <Text style={styles.rowLabel}>{s.label}</Text>
              {summary ? <Text style={styles.rowValue} numberOfLines={1}>{summary}</Text> : null}
            </View>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        );
      })}

      {isGuest && (
        <>
          <Text style={styles.sectionTitle}>ACCOUNT</Text>
          <TouchableOpacity style={styles.claimBtn} onPress={() => setClaimModal(true)}>
            <Text style={styles.claimTitle}>Save your progress</Text>
            <Text style={styles.claimSub}>Create an account to keep your data across devices</Text>
          </TouchableOpacity>
        </>
      )}

      <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
        <Text style={styles.signOutText}>{isGuest ? 'Exit Guest Mode' : 'Sign Out'}</Text>
      </TouchableOpacity>

      <Modal visible={claimModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setClaimModal(false)}>
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Create Account</Text>
            <TouchableOpacity onPress={() => setClaimModal(false)}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.modalSub}>Your meal plans and preferences will be saved.</Text>

          <Text style={styles.inputLabel}>Name (optional)</Text>
          <TextInput style={styles.input} value={claimName} onChangeText={setClaimName} placeholder="Display name" placeholderTextColor={COLORS.muted} autoCapitalize="words" />

          <Text style={styles.inputLabel}>Email</Text>
          <TextInput style={styles.input} value={claimEmail} onChangeText={setClaimEmail} placeholder="you@example.com" placeholderTextColor={COLORS.muted} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />

          <Text style={styles.inputLabel}>Password</Text>
          <TextInput style={styles.input} value={claimPassword} onChangeText={setClaimPassword} placeholder="At least 8 characters" placeholderTextColor={COLORS.muted} secureTextEntry />

          {claimError ? <Text style={styles.claimError}>{claimError}</Text> : null}

          <TouchableOpacity style={[styles.claimSubmit, (!claimEmail || !claimPassword) && styles.disabled]} onPress={handleClaim} disabled={claimLoading || !claimEmail || !claimPassword}>
            {claimLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.claimSubmitText}>Create Account</Text>}
          </TouchableOpacity>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 60 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 24, gap: 16 },
  headerText: { flex: 1 },
  name: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  email: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  nudge: { fontSize: 12, color: COLORS.warning, marginTop: 6 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: COLORS.muted, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8, letterSpacing: 1 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  rowContent: { flex: 1 },
  rowLabel: { fontSize: 15, color: COLORS.text },
  rowValue: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  arrow: { fontSize: 20, color: COLORS.muted, marginLeft: 8 },
  signOutBtn: { marginHorizontal: 16, marginTop: 32, borderWidth: 2, borderColor: COLORS.danger, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  signOutText: { color: COLORS.danger, fontWeight: '700', fontSize: 16 },
  claimBtn: { marginHorizontal: 16, backgroundColor: COLORS.primary, borderRadius: 14, padding: 16 },
  claimTitle: { color: '#fff', fontWeight: '700', fontSize: 16 },
  claimSub: { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginTop: 4 },
  modal: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 20, paddingTop: 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  modalClose: { fontSize: 20, color: COLORS.muted, padding: 4 },
  modalSub: { fontSize: 14, color: COLORS.muted, marginBottom: 20 },
  inputLabel: { fontSize: 11, fontWeight: '700', color: COLORS.muted, marginTop: 16, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 12, padding: 14, fontSize: 15, color: COLORS.text, backgroundColor: COLORS.card },
  claimError: { color: COLORS.danger, fontSize: 13, marginTop: 8 },
  claimSubmit: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 24 },
  claimSubmitText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.4 },
});
