import React from 'react';
import { View, Text, StyleSheet, TextInput, Pressable } from 'react-native';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react-native';
import { LabOnboardingColors as C } from '../../../constants/LabOnboardingColors';
import {
  LAB_OCR_FIELDS,
  type ExtractedLabField,
  type LabFieldKey,
} from '../../../utils/labOnboarding';
import {
  confidenceLabel,
  isHighConfidence,
} from '../../../utils/labOcrConstants';

const FONT = { medium: 'DMSans_500Medium', bold: 'DMSans_700Bold' };

type Props = {
  values: Record<LabFieldKey, string>;
  statuses: Record<LabFieldKey, ExtractedLabField['status']>;
  confidences: Record<LabFieldKey, number>;
  onChangeValue: (key: LabFieldKey, text: string) => void;
  onRescan: () => void;
};

function RowIcon({
  status,
  confidence,
  hasValue,
}: {
  status: ExtractedLabField['status'];
  confidence: number;
  hasValue: boolean;
}) {
  if (!hasValue || status === 'missing') {
    return <XCircle size={22} color="#ef4444" />;
  }
  if (status === 'low' || !isHighConfidence(confidence)) {
    return <AlertTriangle size={22} color="#f59e0b" />;
  }
  return <CheckCircle2 size={22} color="#22c55e" />;
}

function rowSubtext(status: ExtractedLabField['status'], confidence: number, hasValue: boolean): string {
  if (!hasValue || status === 'missing') return 'Not found — enter manually';
  if (status === 'low' || !isHighConfidence(confidence)) return 'Low confidence — please verify';
  return 'High confidence — trusted';
}

export function LabOcrReviewPanel({
  values,
  statuses,
  confidences,
  onChangeValue,
  onRescan,
}: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Review extracted values</Text>
      <Text style={styles.subtitle}>
        Correct anything that looks wrong. Required fields must be filled before running prediction.
      </Text>

      {LAB_OCR_FIELDS.map((field) => {
        const hasValue = values[field.key].trim().length > 0;
        const status = statuses[field.key];
        const conf = confidences[field.key] ?? 0;
        const warn = hasValue && (status === 'low' || !isHighConfidence(conf));
        const missing = !hasValue;

        return (
          <View
            key={field.key}
            style={[
              styles.row,
              warn && styles.rowWarn,
              missing && styles.rowMissing,
            ]}
          >
            <View style={styles.rowHead}>
              <RowIcon status={status} confidence={conf} hasValue={hasValue} />
              <View style={styles.rowMeta}>
                <Text style={styles.rowLabel}>{field.label}</Text>
                <Text style={[styles.rowSub, missing && styles.rowSubMissing, warn && styles.rowSubWarn]}>
                  {rowSubtext(status, conf, hasValue)}
                </Text>
              </View>
              {hasValue && conf > 0 ? (
                <View style={[styles.confBadge, warn ? styles.confWarn : styles.confOk]}>
                  <Text style={[styles.confText, warn ? styles.confTextWarn : styles.confTextOk]}>
                    {confidenceLabel(conf)}
                  </Text>
                </View>
              ) : null}
            </View>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                value={values[field.key]}
                onChangeText={(text) => onChangeValue(field.key, text)}
                keyboardType="numeric"
                placeholder={`${field.placeholder} (${field.min}–${field.max})`}
                placeholderTextColor={C.onSurfaceVariant}
              />
              <Text style={styles.unit}>{field.unit}</Text>
            </View>
          </View>
        );
      })}

      <Pressable onPress={onRescan} style={styles.rescanLink}>
        <Text style={styles.rescanText}>Re-scan</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  title: { fontFamily: FONT.bold, fontSize: 22, color: C.onSurface },
  subtitle: { fontFamily: FONT.medium, fontSize: 14, lineHeight: 20, color: C.onSurfaceVariant },
  row: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.outlineVariant,
    padding: 14,
    gap: 10,
  },
  rowWarn: { borderColor: '#fed7aa', backgroundColor: '#fffbeb' },
  rowMissing: { borderColor: '#fecaca', backgroundColor: '#fef2f2' },
  rowHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  rowMeta: { flex: 1 },
  rowLabel: { fontFamily: FONT.bold, fontSize: 15, color: C.onSurface },
  rowSub: { fontFamily: FONT.medium, fontSize: 11, color: C.onSurfaceVariant, marginTop: 2 },
  rowSubWarn: { color: '#c2410c' },
  rowSubMissing: { color: '#dc2626' },
  confBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  confOk: { backgroundColor: '#dcfce7' },
  confWarn: { backgroundColor: '#ffedd5' },
  confText: { fontFamily: FONT.bold, fontSize: 9 },
  confTextOk: { color: '#16a34a' },
  confTextWarn: { color: '#ea580c' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: C.outlineVariant,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FONT.medium,
    fontSize: 16,
    color: C.onSurface,
    backgroundColor: '#fff',
  },
  unit: { fontFamily: FONT.medium, fontSize: 13, color: C.onSurfaceVariant, minWidth: 48 },
  rescanLink: { alignSelf: 'center', paddingVertical: 8 },
  rescanText: { fontFamily: FONT.bold, fontSize: 14, color: C.onSurfaceVariant },
});
