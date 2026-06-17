import React, { useMemo } from 'react';
import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import {
  RANGE_CATEGORY_LABELS,
  type RangeCategory,
} from '../../utils/rangeCategory';

type Props = {
  category: RangeCategory;
  compact?: boolean;
  style?: ViewStyle;
  /** Override palette for light-on-dark contexts */
  variant?: 'dashboard' | 'lab';
};

const DASHBOARD_STYLES: Record<
  RangeCategory,
  { bg: string; text: string; border: string }
> = {
  within_range: { bg: '#f0fdf4', text: '#16a34a', border: '#bbf7d0' },
  elevated: { bg: '#fff7ed', text: '#ea580c', border: '#fed7aa' },
  below_range: { bg: '#eff6ff', text: '#2563eb', border: '#bfdbfe' },
  missing: { bg: '#f8fafc', text: '#94a3b8', border: '#e2e8f0' },
};

const LAB_STYLES: Record<
  RangeCategory,
  { bg: string; text: string; border: string }
> = {
  within_range: { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' },
  elevated: { bg: '#fff7ed', text: '#c2410c', border: '#fed7aa' },
  below_range: { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
  missing: { bg: '#f8fafc', text: '#64748b', border: '#e2e8f0' },
};

export function RangeCategoryBadge({
  category,
  compact = false,
  style,
  variant = 'dashboard',
}: Props) {
  const palette = useMemo(
    () => (variant === 'lab' ? LAB_STYLES[category] : DASHBOARD_STYLES[category]),
    [category, variant]
  );

  return (
    <View
      style={[
        styles.badge,
        compact && styles.badgeCompact,
        { backgroundColor: palette.bg, borderColor: palette.border },
        style,
      ]}
    >
      <Text
        style={[styles.text, compact && styles.textCompact, { color: palette.text }]}
        numberOfLines={1}
      >
        {RANGE_CATEGORY_LABELS[category]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeCompact: {
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  text: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 11,
    letterSpacing: 0.2,
  },
  textCompact: {
    fontSize: 9,
  },
});
