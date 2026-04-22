import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { signIn, register, guestSignIn } from '../../services/auth';
import { COLORS } from '../../constants';

export default function SignIn() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit() {
    setError('');
    if (!email.trim() || !password) return setError('Email and password are required');
    setLoading(true);
    try {
      const result = mode === 'login'
        ? await signIn(email.trim(), password)
        : await register(email.trim(), password, displayName.trim() || undefined);
      if (result.onboarding_done) router.replace('/(tabs)/home');
      else router.replace('/(onboarding)/diet');
    } catch (e: any) {
      setError(e.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  async function handleGuest() {
    setGuestLoading(true);
    try {
      const result = await guestSignIn();
      if (result.onboarding_done) router.replace('/(tabs)/home');
      else router.replace('/(onboarding)/diet');
    } catch (e: any) {
      setError(e.message || 'Something went wrong');
    } finally {
      setGuestLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.logoArea}>
          <Text style={styles.emoji}>🍽️</Text>
          <Text style={styles.appTitle}>MealMind</Text>
          <Text style={styles.subtitle}>Personalised meal planning, powered by AI</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.toggle}>
            <TouchableOpacity
              style={[styles.toggleBtn, mode === 'login' && styles.toggleBtnOn]}
              onPress={() => { setMode('login'); setError(''); }}
            >
              <Text style={[styles.toggleText, mode === 'login' && styles.toggleTextOn]}>Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, mode === 'register' && styles.toggleBtnOn]}
              onPress={() => { setMode('register'); setError(''); }}
            >
              <Text style={[styles.toggleText, mode === 'register' && styles.toggleTextOn]}>Create Account</Text>
            </TouchableOpacity>
          </View>

          {mode === 'register' && (
            <TextInput
              style={styles.input}
              placeholder="Display name (optional)"
              placeholderTextColor={COLORS.muted}
              value={displayName}
              onChangeText={setDisplayName}
              autoCapitalize="words"
              returnKeyType="next"
            />
          )}

          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={COLORS.muted}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={COLORS.muted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity style={styles.btn} onPress={handleSubmit} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.btnText}>{mode === 'login' ? 'Sign In' : 'Create Account'}</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity style={styles.guestBtn} onPress={handleGuest} disabled={guestLoading}>
          {guestLoading
            ? <ActivityIndicator color={COLORS.muted} />
            : <Text style={styles.guestText}>Continue without account</Text>}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: COLORS.background, justifyContent: 'center', padding: 24 },
  logoArea: { alignItems: 'center', marginBottom: 36 },
  emoji: { fontSize: 60, marginBottom: 10 },
  appTitle: { fontSize: 34, fontWeight: '800', color: COLORS.primary, letterSpacing: -1 },
  subtitle: { fontSize: 15, color: COLORS.muted, marginTop: 6, textAlign: 'center' },
  card: { backgroundColor: COLORS.card, borderRadius: 20, padding: 20, gap: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  toggle: { flexDirection: 'row', backgroundColor: COLORS.background, borderRadius: 12, padding: 4, marginBottom: 4 },
  toggleBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  toggleBtnOn: { backgroundColor: COLORS.primary },
  toggleText: { fontWeight: '600', color: COLORS.muted, fontSize: 14 },
  toggleTextOn: { color: '#fff' },
  input: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 12, padding: 14, fontSize: 15, color: COLORS.text, backgroundColor: COLORS.background },
  btn: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 4 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  error: { color: COLORS.danger, fontSize: 13, textAlign: 'center' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerText: { fontSize: 12, color: COLORS.muted },
  guestBtn: { paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 14, marginTop: 4 },
  guestText: { fontSize: 15, color: COLORS.muted, fontWeight: '500' },
});
