import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, LayoutAnimation } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { COLORS } from '../constants';

interface Props {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  minDate?: Date;
}

function toDate(val: string): Date {
  if (!val || !val.trim()) return new Date();
  // Parse YYYY-MM-DD in local time (not UTC)
  const [y, m, d] = val.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return isNaN(date.getTime()) ? new Date() : date;
}

function toISO(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function DatePickerField({ value, onChange, placeholder = 'Select date', minDate }: Props) {
  const [expanded, setExpanded] = useState(false);

  function toggle() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((v) => !v);
  }

  function onNativeChange(event: DateTimePickerEvent, date?: Date) {
    if (Platform.OS === 'android') {
      setExpanded(false);
      if (event.type === 'set' && date) onChange(toISO(date));
    } else {
      if (date) onChange(toISO(date));
    }
  }

  function clear() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    onChange('');
    setExpanded(false);
  }

  const label = value
    ? new Date(value + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : placeholder;

  return (
    <View>
      <TouchableOpacity
        style={[styles.field, !value && styles.fieldEmpty, expanded && styles.fieldActive]}
        onPress={toggle}
        activeOpacity={0.7}
      >
        <View style={styles.fieldLeft}>
          <Text style={styles.icon}>📅</Text>
          <Text style={[styles.fieldText, !value && styles.placeholderText]}>{label}</Text>
        </View>
        <View style={styles.fieldRight}>
          {value && (
            <TouchableOpacity
              onPress={clear}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.clearBtn}
            >
              <Text style={styles.clearText}>✕</Text>
            </TouchableOpacity>
          )}
          <Text style={[styles.chevron, expanded && styles.chevronUp]}>›</Text>
        </View>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.pickerWrapper}>
          <DateTimePicker
            value={toDate(value)}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            minimumDate={minDate}
            onChange={onNativeChange}
            style={Platform.OS === 'ios' ? styles.iosPicker : undefined}
            themeVariant="light"
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 14,
    backgroundColor: COLORS.card,
  },
  fieldEmpty: { borderColor: COLORS.border },
  fieldActive: { borderColor: COLORS.primary },
  fieldLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fieldRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fieldText: { fontSize: 15, color: COLORS.text },
  placeholderText: { color: COLORS.muted },
  icon: { fontSize: 15 },
  chevron: { fontSize: 20, color: COLORS.muted, transform: [{ rotate: '90deg' }] },
  chevronUp: { transform: [{ rotate: '-90deg' }] },
  clearBtn: { padding: 2 },
  clearText: { fontSize: 13, color: COLORS.muted },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    marginTop: 4,
    overflow: 'hidden',
    backgroundColor: COLORS.card,
  },
  iosPicker: { width: '100%' },
});
