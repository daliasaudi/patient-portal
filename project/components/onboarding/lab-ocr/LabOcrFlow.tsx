import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { Sparkles, X } from 'lucide-react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { apiClient } from '../../../config/api';
import { showToast } from '../../../components/ToastProvider';
import { LabOnboardingColors as C } from '../../../constants/LabOnboardingColors';
import { authService } from '../../../services/authService';
import { resolveOnboardingRoute } from '../../../utils/resolveOnboardingRoute';
import { useOnboardingNav } from '../../../utils/useOnboardingNav';
import {
  LAB_OCR_FIELDS,
  type ExtractedLabField,
  type LabFieldKey,
} from '../../../utils/labOnboarding';
import {
  OCR_SCAN_FIELD_ORDER,
  type OcrPhase,
  formatLabFieldValue,
  parseLabFieldValue,
} from '../../../utils/labOcrConstants';
import { LabOcrStepHeader } from './LabOcrStepHeader';
import { LabOcrUploadPanel } from './LabOcrUploadPanel';
import { LabOcrScanningPanel, type ScanFieldRow } from './LabOcrScanningPanel';
import { LabOcrReviewPanel } from './LabOcrReviewPanel';
import { useResponsive } from '../../../hooks/useResponsive';
import { onboardingScrollContent } from '../../../utils/responsiveStyles';

const FONT = { medium: 'DMSans_500Medium', bold: 'DMSans_700Bold' };

type LabUploadResult = {
  id: number;
  ocr_status?: string;
  ocr_extracted_values?: Partial<Record<LabFieldKey, ExtractedLabField>>;
};

type Props = {
  initialPhase?: OcrPhase;
};

const emptyValues = (): Record<LabFieldKey, string> => ({
  cholesterol_total: '',
  ldl_cholesterol: '',
  hdl_cholesterol: '',
  triglycerides: '',
  systolic_bp: '',
  diastolic_bp: '',
  heart_rate: '',
  hba1c: '',
});

const emptyStatuses = (): Record<LabFieldKey, ExtractedLabField['status']> => ({
  cholesterol_total: 'missing',
  ldl_cholesterol: 'missing',
  hdl_cholesterol: 'missing',
  triglycerides: 'missing',
  systolic_bp: 'missing',
  diastolic_bp: 'missing',
  heart_rate: 'missing',
  hba1c: 'missing',
});

const emptyConfidences = (): Record<LabFieldKey, number> => ({
  cholesterol_total: 0,
  ldl_cholesterol: 0,
  hdl_cholesterol: 0,
  triglycerides: 0,
  systolic_bp: 0,
  diastolic_bp: 0,
  heart_rate: 0,
  hba1c: 0,
});

async function uploadAsset(asset: ImagePicker.ImagePickerAsset): Promise<LabUploadResult> {
  const name = asset.fileName || `lab-${Date.now()}.jpg`;
  const type = asset.mimeType || 'image/jpeg';
  if (Platform.OS === 'web') {
    const blob = await fetch(asset.uri).then((r) => r.blob());
    const file =
      typeof File !== 'undefined'
        ? new File([blob], name, { type: type || blob.type || 'image/jpeg' })
        : blob;
    return apiClient.uploadLabFile(file);
  }
  return apiClient.uploadLabFile({ uri: asset.uri, name, type });
}

export function LabOcrFlow({ initialPhase = 'upload' }: Props) {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const { goBack, canGoBack, stepInfo } = useOnboardingNav(
    initialPhase === 'review' ? 'lab-review' : 'lab-upload'
  );
  const { isMd } = useResponsive();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const revealTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const [phase, setPhase] = useState<OcrPhase>(initialPhase);
  const [fileName, setFileName] = useState('lab_report.jpg');
  const [uploadResult, setUploadResult] = useState<LabUploadResult | null>(null);
  const [scanFields, setScanFields] = useState<ScanFieldRow[]>([]);
  const [scanProgress, setScanProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(initialPhase === 'review');

  const [values, setValues] = useState(emptyValues);
  const [statuses, setStatuses] = useState(emptyStatuses);
  const [confidences, setConfidences] = useState(emptyConfidences);

  const applyExtracted = useCallback((result: LabUploadResult) => {
    const extracted = result.ocr_extracted_values ?? {};
    const nextValues = emptyValues();
    const nextStatuses = emptyStatuses();
    const nextConfidences = emptyConfidences();
    const rows: ScanFieldRow[] = OCR_SCAN_FIELD_ORDER.map((key) => {
      const cell = extracted[key];
      if (cell?.value != null) {
        nextValues[key] = formatLabFieldValue(key, cell.value);
        nextStatuses[key] = cell.status || 'ok';
        nextConfidences[key] = cell.confidence ?? 0.9;
        return { key, state: 'detected' as const, cell };
      }
      return { key, state: 'detected' as const, cell: { value: null, confidence: 0, status: 'missing' } };
    });
    setValues(nextValues);
    setStatuses(nextStatuses);
    setConfidences(nextConfidences);
    setScanFields(rows);
    setUploadResult(result);
  }, []);

  useEffect(() => {
    if (initialPhase !== 'review') return;
    (async () => {
      try {
        const data = (await apiClient.getCurrentLabUpload()) as LabUploadResult;
        applyExtracted(data);
        setFileName('lab_report.jpg');
      } catch {
        setPhase('upload');
      } finally {
        setLoadingExisting(false);
      }
    })();
  }, [initialPhase, applyExtracted]);

  useEffect(() => {
    return () => {
      if (revealTimer.current) clearInterval(revealTimer.current);
    };
  }, []);

  const startProgressiveScan = (name: string, uploadPromise: Promise<LabUploadResult>) => {
    setFileName(name);
    setPhase('scanning');
    setScanProgress(8);

    let idx = 0;
    setScanFields(
      OCR_SCAN_FIELD_ORDER.map((key, i) => ({
        key,
        state: i === 0 ? 'reading' : 'pending',
      }))
    );

    revealTimer.current = setInterval(() => {
      idx += 1;
      setScanProgress(Math.min(12 + idx * 12, 88));
      setScanFields(
        OCR_SCAN_FIELD_ORDER.map((key, i) => {
          if (i < idx) return { key, state: 'reading' as const };
          if (i === idx) return { key, state: 'reading' as const };
          return { key, state: 'pending' as const };
        })
      );
      if (idx >= OCR_SCAN_FIELD_ORDER.length && revealTimer.current) {
        clearInterval(revealTimer.current);
      }
    }, 420);

    uploadPromise
      .then(async (result) => {
        if (revealTimer.current) clearInterval(revealTimer.current);
        applyExtracted(result);
        setScanProgress(100);
        await refreshUser();
        setTimeout(() => setPhase('review'), 500);
      })
      .catch((e: unknown) => {
        if (revealTimer.current) clearInterval(revealTimer.current);
        setPhase('upload');
        showToast.error('Upload', e instanceof Error ? e.message : 'Upload failed.');
      })
      .finally(() => setBusy(false));
  };

  const runUpload = (name: string, promise: Promise<LabUploadResult>) => {
    setBusy(true);
    startProgressiveScan(name, promise);
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      showToast.error('Permission', 'Camera access is required.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.9 });
    if (result.canceled || !result.assets[0]) return;
    runUpload('camera-capture.jpg', uploadAsset(result.assets[0]));
  };

  const pickGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast.error('Permission', 'Photo library access is required.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.9,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    runUpload(asset.fileName || 'lab-image.jpg', uploadAsset(asset));
  };

  const pickPdfWeb = () => fileInputRef.current?.click();

  const onWebFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    runUpload(file.name, apiClient.uploadLabFile(file));
    event.target.value = '';
  };

  const pickPdf = () => {
    if (Platform.OS === 'web') {
      pickPdfWeb();
      return;
    }
    pickGallery();
  };

  const handleRescan = () => {
    setPhase('upload');
    setUploadResult(null);
    setScanFields([]);
    setScanProgress(0);
    setValues(emptyValues());
    setStatuses(emptyStatuses());
    setConfidences(emptyConfidences());
  };

  const handleSkip = async () => {
    try {
      setBusy(true);
      await apiClient.updateOnboardingLabChoice(false);
      await refreshUser();
      router.replace('/onboarding/health-features');
    } catch (e: unknown) {
      showToast.error('Error', e instanceof Error ? e.message : 'Could not cancel.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirm = async () => {
    if (!uploadResult) return;
    const payload: Record<string, number | boolean> = { review_confirmed: true };
    for (const field of LAB_OCR_FIELDS) {
      const raw = values[field.key].trim();
      if (!raw) continue;
      const num = parseLabFieldValue(field.key, raw);
      if (num == null || num < field.min || num > field.max) {
        showToast.error('Validation', `${field.label} must be between ${field.min} and ${field.max}.`);
        return;
      }
      payload[field.key] = num;
    }
    if (!payload.systolic_bp || !payload.diastolic_bp || !payload.heart_rate) {
      showToast.error('Validation', 'Systolic BP, diastolic BP, and heart rate are required.');
      return;
    }
    try {
      setBusy(true);
      await apiClient.reviewLabUpload(uploadResult.id, payload);
      const completingPending = Boolean(user?.onboarding_completed && user?.lab_upload_pending);
      if (completingPending) {
        await apiClient.completeLabData({
          systolic_bp: payload.systolic_bp as number,
          diastolic_bp: payload.diastolic_bp as number,
          heart_rate: payload.heart_rate as number,
          cholesterol_total: (payload.cholesterol_total as number) ?? null,
          ldl_cholesterol: (payload.ldl_cholesterol as number) ?? null,
          hdl_cholesterol: (payload.hdl_cholesterol as number) ?? null,
          triglycerides: (payload.triglycerides as number) ?? null,
          hba1c: (payload.hba1c as number) ?? null,
          source_lab_upload_id: uploadResult.id,
        });
        await refreshUser();
        showToast.success('Prediction ready', 'Your full risk score has been updated.');
        router.replace('/(tabs)');
      } else {
        await refreshUser();
        const refreshed = await authService.getCurrentUser();
        showToast.success('Saved', 'Running prediction with your lab values.');
        router.replace(await resolveOnboardingRoute(refreshed));
      }
    } catch (e: unknown) {
      showToast.error('Error', e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  };

  if (loadingExisting) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <LabOcrStepHeader
        stepLabel={stepInfo.label}
        canGoBack={canGoBack && phase === 'upload'}
        onGoBack={goBack}
      />

      <ScrollView contentContainerStyle={[styles.scroll, onboardingScrollContent(isMd)]} showsVerticalScrollIndicator={false}>
        {phase === 'upload' ? (
          <LabOcrUploadPanel
            onTakePhoto={takePhoto}
            onPickGallery={pickGallery}
            onPickPdf={pickPdf}
            disabled={busy}
          />
        ) : null}
        {phase === 'scanning' ? (
          <LabOcrScanningPanel fileName={fileName} fields={scanFields} scanProgress={scanProgress} />
        ) : null}
        {phase === 'review' ? (
          <LabOcrReviewPanel
            values={values}
            statuses={statuses}
            confidences={confidences}
            onChangeValue={(key, text) => {
              setValues((prev) => ({ ...prev, [key]: text }));
              setStatuses((prev) => ({
                ...prev,
                [key]: text.trim() ? 'ok' : 'missing',
              }));
            }}
            onRescan={handleRescan}
          />
        ) : null}
      </ScrollView>

      {Platform.OS === 'web' ? (
        <>
          {/* @ts-expect-error web input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,application/pdf"
            style={{ display: 'none' }}
            onChange={onWebFile}
          />
        </>
      ) : null}

      <View style={styles.footer}>
        <Pressable onPress={handleSkip} disabled={busy || phase === 'scanning'} style={styles.cancelBtn}>
          <X size={16} color={C.onSurfaceVariant} />
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={phase === 'review' ? handleConfirm : undefined}
          disabled={busy || phase !== 'review'}
          style={[styles.saveBtn, phase !== 'review' && styles.saveBtnDisabled]}
        >
          {busy && phase === 'review' ? (
            <ActivityIndicator color={C.onPrimary} />
          ) : (
            <>
              <Sparkles size={18} color={C.onPrimary} />
              <Text style={styles.saveBtnText}>
                {phase === 'review' ? 'Confirm & run prediction' : 'Save & Predict'}
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.background },
  scroll: { gap: 12 },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    borderTopWidth: 1,
    borderTopColor: C.outlineVariant,
    backgroundColor: C.surface,
    gap: 12,
  },
  cancelBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8 },
  cancelText: { fontFamily: FONT.bold, fontSize: 14, color: C.onSurfaceVariant },
  saveBtn: {
    flex: 1,
    maxWidth: 360,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: C.primary,
    paddingVertical: 14,
    borderRadius: 999,
  },
  saveBtnDisabled: { opacity: 0.45 },
  saveBtnText: { fontFamily: FONT.bold, fontSize: 15, color: C.onPrimary },
});
