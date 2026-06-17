import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { LabOnboardingColors as C } from '../../../constants/LabOnboardingColors';

const FONT = { medium: 'DMSans_500Medium', bold: 'DMSans_700Bold' };

type Props = {
  stepLabel: string;
  canGoBack: boolean;
  onGoBack: () => void;
};

export function LabOcrStepHeader({ stepLabel, canGoBack, onGoBack }: Props) {
  return (
    <View style={styles.header}>
      {canGoBack ? (
        <Pressable style={styles.headerBtn} onPress={onGoBack}>
          <ArrowLeft size={22} color={C.primary} />
        </Pressable>
      ) : (
        <View style={styles.headerBtn} />
      )}
      <Text style={styles.headerTitle}>Health Profile</Text>
      <View style={styles.stepPill}>
        <Text style={styles.stepPillText}>{stepLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: C.surface,
    borderBottomWidth: 1,
    borderBottomColor: C.outlineVariant,
  },
  headerBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: FONT.bold, fontSize: 17, color: C.onSurface },
  stepPill: {
    backgroundColor: C.primaryFixed,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  stepPillText: { fontFamily: FONT.bold, fontSize: 11, color: C.primary },
});
