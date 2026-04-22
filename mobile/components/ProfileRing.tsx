import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../constants';

interface Props { score: number }

export function ProfileRing({ score }: Props) {
  const size = 80;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(score, 100) / 100;

  return (
    <View style={styles.container}>
      <View style={[styles.ring, { width: size, height: size, borderRadius: size / 2 }]}>
        <View
          style={[
            styles.progress,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: strokeWidth,
              borderColor: score >= 45 ? COLORS.primary : COLORS.warning,
            },
          ]}
        />
        <View style={styles.innerContent}>
          <Text style={styles.score}>{score}</Text>
          <Text style={styles.label}>/ 100</Text>
        </View>
      </View>
      <Text style={styles.title}>Profile</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center' },
  ring: { position: 'relative', justifyContent: 'center', alignItems: 'center', backgroundColor: '#F0FAF4' },
  progress: { position: 'absolute' },
  innerContent: { alignItems: 'center' },
  score: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  label: { fontSize: 10, color: COLORS.muted },
  title: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
});
