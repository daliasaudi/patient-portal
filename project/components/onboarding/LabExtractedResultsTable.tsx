import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LabOnboardingColors as C } from '../../constants/LabOnboardingColors';
import { RangeCategoryBadge } from '../dashboard/RangeCategoryBadge';
import { categorizeByBounds } from '../../utils/rangeCategory';
import {
  LAB_OCR_FIELDS,
  type ExtractedLabField,
  type LabFieldKey,
} from '../../utils/labOnboarding';

const FONT = { medium: 'DMSans_500Medium', bold: 'DMSans_700Bold' };

type Props = {
  extracted: Partial<Record<LabFieldKey, ExtractedLabField>>;
  engine?: string;
  ocrStatus?: string;
};

function formatValue(cell: ExtractedLabField | undefined): string {
  if (cell?.value == null) return '—';
  const n = cell.value;
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function LabExtractedResultsTable({ extracted, engine, ocrStatus }: Props) {
  const foundCount = LAB_OCR_FIELDS.filter((f) => extracted[f.key]?.value != null).length;
  const verified = ocrStatus === 'success' || foundCount >= 4;

  return (
    <View style={styles.wrap}>
      <View style={styles.previewHeader}>
        <Text style={styles.previewLabel}>SCANNED PREVIEW</Text>
        {verified ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>AI VERIFIED</Text>
          </View>
        ) : null}
      </View>

      {engine ? (
        <Text style={styles.engineText}>Extracted with {engine === 'paddleocr' ? 'PaddleOCR' : engine}</Text>
      ) : null}

      <View style={styles.table}>
        <View style={styles.tableHead}>
          <Text style={[styles.th, styles.colTest]}>Test</Text>
          <Text style={[styles.th, styles.colValue]}>Result</Text>
          <Text style={[styles.th, styles.colUnit]}>Unit</Text>
          <Text style={[styles.th, styles.colStatus]}> </Text>
        </View>

        {LAB_OCR_FIELDS.map((field, index) => {
          const cell = extracted[field.key];
          const hasValue = cell?.value != null;
          const category = hasValue
            ? categorizeByBounds(cell?.value, field.min, field.max)
            : 'missing';
          return (
            <View
              key={field.key}
              style={[styles.tableRow, index % 2 === 1 && styles.tableRowAlt]}
            >
              <Text style={[styles.td, styles.colTest, styles.testName]}>{field.label}</Text>
              <Text
                style={[
                  styles.td,
                  styles.colValue,
                  styles.valueText,
                  !hasValue && styles.valueMissing,
                ]}
              >
                {formatValue(cell)}
              </Text>
              <Text style={[styles.td, styles.colUnit, styles.unitText]}>{field.unit}</Text>
              <View style={[styles.colStatus, styles.statusCell]}>
                <RangeCategoryBadge category={category} compact variant="lab" />
              </View>
            </View>
          );
        })}
      </View>

      <Text style={styles.footerNote}>
        {foundCount} of {LAB_OCR_FIELDS.length} values detected
        {foundCount === 0 ? ' — you can edit values on the next screen.' : '.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: C.surfaceContainerLowest,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.outlineVariant,
    padding: 16,
    gap: 12,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewLabel: {
    fontFamily: FONT.bold,
    fontSize: 12,
    letterSpacing: 1.2,
    color: C.secondary,
  },
  badge: {
    backgroundColor: C.primaryFixed,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontFamily: FONT.bold,
    fontSize: 10,
    letterSpacing: 0.6,
    color: C.primary,
  },
  engineText: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: C.onSurfaceVariant,
  },
  table: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.outlineVariant,
  },
  tableHead: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surfaceContainerHigh,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
  },
  tableRowAlt: {
    backgroundColor: C.surfaceContainerLow,
  },
  th: {
    fontFamily: FONT.bold,
    fontSize: 11,
    color: C.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  td: {
    fontFamily: FONT.medium,
    fontSize: 14,
    color: C.onSurface,
  },
  colTest: { flex: 2.2 },
  colValue: { flex: 1.1, textAlign: 'right' },
  colUnit: { flex: 1, textAlign: 'center' },
  colStatus: { width: 96, alignItems: 'flex-end' },
  testName: { fontFamily: FONT.bold, fontSize: 13 },
  valueText: { fontFamily: FONT.bold, color: C.secondary },
  valueMissing: { color: C.onSurfaceVariant, fontFamily: FONT.medium },
  unitText: { fontSize: 12, color: C.onSurfaceVariant },
  statusCell: { justifyContent: 'center' },
  footerNote: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: C.onSurfaceVariant,
    lineHeight: 18,
  },
});
