import React, { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useLogoutAndRedirect } from '../../hooks/useLogoutAndRedirect';
import { useNavigateToLabUpload } from '../../hooks/useNavigateToLabUpload';
import { apiClient } from '../../config/api';
import { dashboardService } from '../../services/dashboardService';
import { glucoseReadingsService } from '../../services/glucoseReadingsService';
import { VitalisDashboard, type VitalisDashboardProps } from '../../components/dashboard/VitalisDashboard';
import { AddGlucoseReadingSheet } from '../../components/glucose/AddGlucoseReadingSheet';
import { GlucoseHistoryModal } from '../../components/glucose/GlucoseHistoryModal';
import { showToast } from '../../components/ToastProvider';
import type { RiskSummary } from '../../types/riskSummary';
import type { GlucoseDayPoint } from '../../components/dashboard/GlucoseTrendChart';
import type { GlucoseReadingType } from '../../types/glucoseReading';

function mapMedStatus(index: number, isOverdue?: boolean): 'taken' | 'missed' | 'upcoming' | 'later' {
  if (index === 0) return 'taken';
  if (isOverdue) return 'missed';
  if (index === 2) return 'upcoming';
  return 'later';
}

export default function DashboardScreen() {
  const { isAuthenticated, user } = useAuth();
  const handleLogout = useLogoutAndRedirect();
  const navigateToLabUpload = useNavigateToLabUpload();
  const [loading, setLoading] = useState(true);
  const [props, setProps] = useState<Partial<VitalisDashboardProps>>({});
  const [riskSummary, setRiskSummary] = useState<RiskSummary | null>(null);
  const [glucoseDays, setGlucoseDays] = useState<GlucoseDayPoint[]>([]);
  const [glucoseTodayDay, setGlucoseTodayDay] = useState('—');
  const [glucoseTodayStatus, setGlucoseTodayStatus] = useState<string | null>(null);
  const [glucoseSheetOpen, setGlucoseSheetOpen] = useState(false);
  const [glucoseHistoryOpen, setGlucoseHistoryOpen] = useState(false);

  const loadGlucose = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await glucoseReadingsService.getDashboard(user.id);
      setGlucoseDays(
        data.days.map((d) => ({
          day: d.day,
          value: d.value != null ? Math.round(d.value) : null,
        }))
      );
      setGlucoseTodayDay(data.today_day);
      setGlucoseTodayStatus(data.today_status);
    } catch {
      setGlucoseDays([]);
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated) {
        setLoading(false);
        return;
      }
      loadDashboard();
    }, [isAuthenticated, user?.id])
  );

  const loadDashboard = async () => {
    try {
      if (!props.medications) setLoading(true);
      const [data, summary] = await Promise.all([
        dashboardService.getDashboardData(),
        apiClient.getRiskSummary().catch(() => null),
      ]);
      setRiskSummary(summary);
      await loadGlucose();

      const medications = (data.medications ?? []).slice(0, 4).map((med, i) => ({
        name: med.name,
        time: med.nextDose?.includes('Overdue') ? '7:30 AM' : med.nextDose || '8:00 AM',
        note: med.frequency || 'Daily',
        status: mapMedStatus(i, med.isOverdue),
      }));

      const appt = data.appointments?.[0];
      let nextAppointment: VitalisDashboardProps['nextAppointment'] = null;
      if (appt) {
        const parts = appt.date?.split(' ') ?? [];
        const month = parts[1]?.slice(0, 3) ?? '—';
        const day = parts[2] ?? '—';
        nextAppointment = {
          month,
          day,
          title: 'Medical Appointment',
          doctor: appt.doctor,
          time: appt.time?.split(' - ')[0] ?? appt.time,
          location: appt.location,
        };
      }

      const labResults = (data.testResults ?? []).slice(0, 4).map((t, i) => ({
        title: t.type,
        date: t.date,
        status: t.status,
        statusColor: t.critical ? '#e040a0' : t.isAbnormal ? '#ea580c' : '#16a34a',
        statusBg: t.critical ? 'rgba(224,64,160,0.1)' : t.isAbnormal ? '#ffedd5' : '#dcfce7',
        highlight: t.critical || i === 0,
      }));

      setProps({
        userName: user?.full_name || data.user?.full_name || 'Patient',
        bloodPressure: data.healthMetrics?.blood_pressure || '128/82',
        bmi: data.healthMetrics?.bmi || '28.4',
        hba1c: typeof data.healthMetrics?.hba1c === 'number' ? data.healthMetrics.hba1c : null,
        hba1cTestedAt: data.healthMetrics?.hba1c_tested_at ?? null,
        medications: medications.length ? medications : undefined,
        nextAppointment,
        labResults: labResults.length ? labResults : undefined,
      });
    } catch (e) {
      console.error('Dashboard load error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGlucose = async (payload: {
    value_mgdl: number;
    reading_type: GlucoseReadingType;
    measured_at: string;
    notes?: string;
  }) => {
    if (!user?.id) return;
    await glucoseReadingsService.create(user.id, { ...payload, source: 'manual' });
    showToast.success('Reading saved', 'Reading saved successfully');
    await loadGlucose();
  };

  return (
    <>
      <VitalisDashboard
        userName={props.userName ?? user?.full_name ?? 'Patient'}
        loading={loading && isAuthenticated}
        bloodPressure={props.bloodPressure}
        bmi={props.bmi}
        hba1c={props.hba1c}
        hba1cTestedAt={props.hba1cTestedAt}
        medications={props.medications}
        nextAppointment={props.nextAppointment}
        labResults={props.labResults}
        riskSummary={riskSummary}
        onUploadLab={navigateToLabUpload}
        glucoseDays={glucoseDays}
        glucoseTodayDay={glucoseTodayDay}
        glucoseTodayStatus={glucoseTodayStatus}
        onViewGlucoseHistory={() => setGlucoseHistoryOpen(true)}
        onAddGlucoseReading={() => setGlucoseSheetOpen(true)}
        patientId={user?.id}
        onLogout={handleLogout}
      />
      <GlucoseHistoryModal
        visible={glucoseHistoryOpen}
        patientId={user?.id}
        onClose={() => setGlucoseHistoryOpen(false)}
      />
      <AddGlucoseReadingSheet
        visible={glucoseSheetOpen}
        onClose={() => setGlucoseSheetOpen(false)}
        onSave={handleSaveGlucose}
      />
    </>
  );
}
