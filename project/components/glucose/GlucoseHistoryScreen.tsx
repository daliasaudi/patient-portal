import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Pressable,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { glucoseReadingsService } from '../../services/glucoseReadingsService';
import { GlucoseStabilityCard, type GlucoseDayPoint } from '../dashboard/GlucoseTrendChart';
import { CandyCard } from '../dashboard/CandyCard';
import { DF, type DashboardPalette } from '../../constants/DashboardColors';
import { useD } from '../../hooks/useDashboardTheme';
import { useResponsive, centeredMaxWidth } from '../../hooks/useResponsive';
import { CONTENT_MAX } from '../../utils/breakpoints';
import { formatMeasuredAt, formatReadingType } from '../../utils/glucoseReadingClassify';
import type { GlucoseReading, GlucoseStatus } from '../../types/glucoseReading';

function statusBadgeStyle(status: GlucoseStatus, D: DashboardPalette) {
  if (status === 'normal') return { bg: '#f0fdf4', color: D.green, border: '#dcfce7' };
  if (status === 'elevated') return { bg: '#fff7ed', color: '#ea580c', border: '#ffedd5' };
  if (status === 'high') return { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' };
  return { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' };
}

type Props = {
  userName?: string;
};

export function GlucoseHistoryScreen({ userName = 'Patient' }: Props) {
  const router = useRouter();
  const D = useD();
  const { isMd, horizontalPadding } = useResponsive();
  const s = useMemo(() => createStyles(D), [D]);
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [readings, setReadings] = useState<GlucoseReading[]>([]);
  const [chartDays, setChartDays] = useState<GlucoseDayPoint[]>([]);
  const [todayDay, setTodayDay] = useState('—');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const [list, dashboard] = await Promise.all([
        glucoseReadingsService.list(user.id, 1, 30, 'desc'),
        glucoseReadingsService.getDashboard(user.id),
      ]);
      setReadings(list.items);
      setChartDays(
        dashboard.days.map((d) => ({
          day: d.day,
          value: d.value != null ? Math.round(d.value) : null,
        }))
      );
      setTodayDay(dashboard.today_day);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load glucose history.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = () => {
    setRefreshing(true);
    void load();
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'left', 'right']}>
      <View style={s.topBar}>
        <Pressable style={s.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={22} color={D.primary} />
        </Pressable>
        <View style={s.topTitles}>
          <Text style={s.pageTitle}>Glucose history</Text>
          <Text style={s.pageSub}>Hello {userName.split(' ')[0]}, last 30 readings</Text>
        </View>
      </View>

      {loading ? (
        <View style={s.centered}>
          <ActivityIndicator size="large" color={D.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[s.scroll, centeredMaxWidth(CONTENT_MAX.glucose), { paddingHorizontal: horizontalPadding }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={D.primary} />}
        >
          {error ? (
            <View style={s.errorBox}>
              <Text style={s.errorText}>{error}</Text>
              <Pressable onPress={() => void load()}>
                <Text style={s.retryText}>Retry</Text>
              </Pressable>
            </View>
          ) : null}

          <CandyCard style={s.chartCard} accent="secondary">
            <GlucoseStabilityCard days={chartDays.length ? chartDays : []} D={D} todayDay={todayDay} showActions={false} />
          </CandyCard>

          <Text style={s.sectionLabel}>All readings</Text>
          {readings.length === 0 ? (
            <View style={s.empty}>
              <Text style={s.emptyTitle}>No readings yet</Text>
              <Text style={s.emptySub}>Add a reading from your dashboard glucose card.</Text>
            </View>
          ) : (
            <View style={isMd ? s.readingsGrid : undefined}>
            {readings.map((r) => {
              const badge = statusBadgeStyle(r.status, D);
              return (
                <View key={r.id} style={[s.row, isMd && s.rowWide]}>
                  <View style={s.rowMain}>
                    <Text style={s.rowValue}>{r.value_mgdl} mg/dL</Text>
                    <Text style={s.rowMeta}>
                      {formatReadingType(r.reading_type)} · {formatMeasuredAt(r.measured_at)}
                    </Text>
                    {r.notes ? <Text style={s.rowNotes}>{r.notes}</Text> : null}
                  </View>
                  <View style={[s.badge, { backgroundColor: badge.bg, borderColor: badge.border }]}>
                    <Text style={[s.badgeText, { color: badge.color }]}>{r.status}</Text>
                  </View>
                </View>
              );
            })}
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function createStyles(D: DashboardPalette) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: D.background },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: D.surfaceContainer,
    },
    topTitles: { flex: 1 },
    pageTitle: { fontFamily: DF.bold, fontSize: 22, color: D.onSurface },
    pageSub: { fontFamily: DF.medium, fontSize: 12, color: D.onSurfaceVariant, marginTop: 2 },
    scroll: { paddingVertical: 16, paddingBottom: 40, gap: 12 },
    readingsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    chartCard: { padding: 16 },
    sectionLabel: {
      fontFamily: DF.bold,
      fontSize: 10,
      color: D.onSurfaceVariant,
      letterSpacing: 2,
      textTransform: 'uppercase',
      marginTop: 8,
      marginBottom: 4,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      padding: 14,
      borderRadius: 16,
      backgroundColor: D.surface,
      borderWidth: 1,
      borderColor: D.cardBorder,
    },
    rowWide: { flex: 1, minWidth: 280, maxWidth: '48%' },
    rowMain: { flex: 1 },
    rowValue: { fontFamily: DF.bold, fontSize: 18, color: D.primary },
    rowMeta: { fontFamily: DF.medium, fontSize: 12, color: D.onSurfaceVariant, marginTop: 4 },
    rowNotes: { fontFamily: DF.medium, fontSize: 12, color: D.onSurface, marginTop: 6, fontStyle: 'italic' },
    badge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      borderWidth: 1,
    },
    badgeText: { fontFamily: DF.bold, fontSize: 10, textTransform: 'capitalize' },
    empty: {
      padding: 32,
      alignItems: 'center',
      borderRadius: 16,
      backgroundColor: D.surfaceContainerLow,
    },
    emptyTitle: { fontFamily: DF.bold, fontSize: 16, color: D.onSurface },
    emptySub: { fontFamily: DF.medium, fontSize: 13, color: D.onSurfaceVariant, marginTop: 6, textAlign: 'center' },
    errorBox: {
      padding: 14,
      borderRadius: 12,
      backgroundColor: 'rgba(229,62,62,0.08)',
      borderWidth: 1,
      borderColor: 'rgba(229,62,62,0.2)',
    },
    errorText: { fontFamily: DF.medium, fontSize: 13, color: D.error },
    retryText: { fontFamily: DF.bold, fontSize: 13, color: D.primary, marginTop: 8 },
  });
}
