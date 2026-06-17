import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import {
  CheckCircle2,
  AlertTriangle,
  MoreHorizontal,
  FileImage,
} from 'lucide-react-native';
import { LabOnboardingColors as C } from '../../../constants/LabOnboardingColors';
import { LAB_OCR_FIELDS, type ExtractedLabField, type LabFieldKey } from '../../../utils/labOnboarding';
import { confidenceLabel, isHighConfidence, isLowConfidence } from '../../../utils/labOcrConstants';

const FONT = { medium: 'DMSans_500Medium', bold: 'DMSans_700Bold' };

export type ScanFieldState = 'pending' | 'reading' | 'detected';

export type ScanFieldRow = {
  key: LabFieldKey;
  state: ScanFieldState;
  cell?: ExtractedLabField;
};

type Props = {
  fileName: string;
  fields: ScanFieldRow[];
  scanProgress: number;
};

export function LabOcrScanningPanel({ fileName, fields, scanProgress }: Props) {
  const scanAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scanAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [scanAnim]);

  const lineTranslate = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 120],
  });

  return (
    <View style={styles.wrap}>
      <View style={styles.scannerFrame}>
        <View style={[styles.corner, styles.cornerTL]} />
        <View style={[styles.corner, styles.cornerTR]} />
        <View style={[styles.corner, styles.cornerBL]} />
        <View style={[styles.corner, styles.cornerBR]} />
        <View style={styles.filePreview}>
          <FileImage size={28} color="#94a3b8" />
          <Text style={styles.fileName}>{fileName}</Text>
        </View>
        <Animated.View style={[styles.scanLine, { transform: [{ translateY: lineTranslate }] }]} />
        <View style={styles.aiBadge}>
          <Text style={styles.aiBadgeText}>AI Extraction in progress…</Text>
        </View>
      </View>

      <Text style={styles.scanTitle}>Scanning your report…</Text>
      <Text style={styles.scanSub}>
        Extracting cholesterol, blood pressure and lipid values with PaddleOCR.
      </Text>
      <View style={styles.miniTrack}>
        <View style={[styles.miniFill, { width: `${scanProgress}%` }]} />
      </View>

      <View style={styles.fieldList}>
        {fields.map((row) => {
          const meta = LAB_OCR_FIELDS.find((f) => f.key === row.key)!;
          const detected = row.state === 'detected' && row.cell?.value != null;
          const reading = row.state === 'reading';
          const conf = row.cell?.confidence ?? 0;
          const low = detected && isLowConfidence(conf);
          const high = detected && isHighConfidence(conf);

          return (
            <View
              key={row.key}
              style={[styles.fieldCard, low && styles.fieldCardWarn]}
            >
              <View style={styles.fieldLeft}>
                {reading ? (
                  <View style={styles.iconGrey}>
                    <MoreHorizontal size={16} color="#94a3b8" />
                  </View>
                ) : detected && high ? (
                  <CheckCircle2 size={22} color="#2563eb" />
                ) : detected && low ? (
                  <AlertTriangle size={22} color={C.primary} />
                ) : (
                  <View style={styles.iconGrey}>
                    <MoreHorizontal size={16} color="#cbd5e1" />
                  </View>
                )}
                <View style={styles.fieldText}>
                  <Text style={styles.fieldLabel}>{meta.label}</Text>
                  <Text style={[styles.fieldSub, low && styles.fieldSubWarn]}>
                    {reading
                      ? 'Reading…'
                      : detected && high
                        ? 'Detected automatically'
                        : detected && low
                          ? 'Low confidence — please verify'
                          : 'Waiting…'}
                  </Text>
                </View>
              </View>
              <View style={styles.fieldRight}>
                {detected ? (
                  <>
                    <Text style={styles.fieldValue}>
                      {Math.round(row.cell!.value!)}{' '}
                      <Text style={styles.fieldUnit}>{meta.unit}</Text>
                    </Text>
                    <View style={[styles.confBadge, low ? styles.confBadgeWarn : styles.confBadgeOk]}>
                      <Text style={[styles.confText, low ? styles.confTextWarn : styles.confTextOk]}>
                        {confidenceLabel(conf)}
                      </Text>
                    </View>
                  </>
                ) : (
                  <View style={styles.placeholderBlock} />
                )}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const CORNER = 22;
const styles = StyleSheet.create({
  wrap: { gap: 14 },
  scannerFrame: {
    height: 160,
    backgroundColor: '#1e293b',
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: CORNER,
    height: CORNER,
    borderColor: '#22c55e',
  },
  cornerTL: { top: 10, left: 10, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 6 },
  cornerTR: { top: 10, right: 10, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 6 },
  cornerBL: { bottom: 10, left: 10, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 6 },
  cornerBR: { bottom: 10, right: 10, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 6 },
  filePreview: {
    borderWidth: 2,
    borderColor: '#475569',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  fileName: { fontFamily: FONT.medium, fontSize: 12, color: '#94a3b8' },
  scanLine: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 2,
    backgroundColor: '#22c55e',
    opacity: 0.85,
    shadowColor: '#22c55e',
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
  aiBadge: {
    position: 'absolute',
    bottom: 12,
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  aiBadgeText: { fontFamily: FONT.bold, fontSize: 11, color: '#fff' },
  scanTitle: { fontFamily: FONT.bold, fontSize: 18, color: C.onSurface },
  scanSub: { fontFamily: FONT.medium, fontSize: 13, lineHeight: 19, color: C.onSurfaceVariant },
  miniTrack: {
    height: 4,
    backgroundColor: C.surfaceContainerHigh,
    borderRadius: 999,
    overflow: 'hidden',
  },
  miniFill: { height: '100%', backgroundColor: C.primary },
  fieldList: { gap: 10 },
  fieldCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.outlineVariant,
    padding: 14,
    gap: 12,
  },
  fieldCardWarn: { backgroundColor: '#fff5f9', borderColor: '#fbcfe8' },
  fieldLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  iconGrey: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldText: { flex: 1 },
  fieldLabel: { fontFamily: FONT.bold, fontSize: 14, color: C.onSurface },
  fieldSub: { fontFamily: FONT.medium, fontSize: 11, color: C.onSurfaceVariant, marginTop: 2 },
  fieldSubWarn: { color: C.primary },
  fieldRight: { alignItems: 'flex-end', gap: 4 },
  fieldValue: { fontFamily: FONT.bold, fontSize: 16, color: C.onSurface },
  fieldUnit: { fontFamily: FONT.medium, fontSize: 12, color: C.onSurfaceVariant },
  confBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  confBadgeOk: { backgroundColor: '#dbeafe' },
  confBadgeWarn: { backgroundColor: C.primaryFixed },
  confText: { fontFamily: FONT.bold, fontSize: 9 },
  confTextOk: { color: '#2563eb' },
  confTextWarn: { color: C.primary },
  placeholderBlock: { width: 48, height: 20, backgroundColor: '#f1f5f9', borderRadius: 4 },
});
