import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { Camera, FileText, Image as ImageIcon, Microscope } from 'lucide-react-native';
import { LabOnboardingColors as C } from '../../../constants/LabOnboardingColors';

const FONT = { medium: 'DMSans_500Medium', bold: 'DMSans_700Bold' };

type Props = {
  onTakePhoto: () => void;
  onPickGallery: () => void;
  onPickPdf: () => void;
  disabled?: boolean;
  webFileInputRef?: React.RefObject<HTMLInputElement | null>;
};

export function LabOcrUploadPanel({
  onTakePhoto,
  onPickGallery,
  onPickPdf,
  disabled,
  webFileInputRef,
}: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.infoBanner}>
        <Microscope size={20} color="#0096cc" />
        <Text style={styles.infoText}>
          We scan your lab report and extract the values automatically. You can review and correct
          anything before saving.
        </Text>
      </View>

      <View style={styles.heroCard}>
        <View style={styles.recommendedBadge}>
          <Text style={styles.recommendedText}>RECOMMENDED</Text>
        </View>
        <View style={styles.cameraCircle}>
          <Camera size={32} color={C.primary} />
        </View>
        <Text style={styles.heroTitle}>Take a photo of your lab report</Text>
        <Text style={styles.heroSub}>
          Position the report flat in good lighting. All values should be fully visible for our AI
          to process them.
        </Text>
        <Pressable
          onPress={onTakePhoto}
          disabled={disabled}
          style={[styles.primaryBtn, disabled && styles.btnDisabled]}
        >
          <Camera size={18} color={C.onPrimary} />
          <Text style={styles.primaryBtnText}>Take Photo</Text>
        </Pressable>
      </View>

      <Text style={styles.orText}>or</Text>

      <View style={styles.secondaryRow}>
        <Pressable
          onPress={onPickPdf}
          disabled={disabled}
          style={[styles.secondaryBtn, disabled && styles.btnDisabled]}
        >
          <FileText size={18} color={C.secondary} />
          <Text style={styles.secondaryBtnText}>Upload PDF</Text>
        </Pressable>
        <Pressable
          onPress={onPickGallery}
          disabled={disabled}
          style={[styles.secondaryBtn, disabled && styles.btnDisabled]}
        >
          <ImageIcon size={18} color={C.secondary} />
          <Text style={styles.secondaryBtnText}>From gallery</Text>
        </Pressable>
      </View>

      {Platform.OS === 'web' && webFileInputRef ? (
        <>
          {/* @ts-expect-error web input */}
          <input ref={webFileInputRef} type="file" style={{ display: 'none' }} />
        </>
      ) : null}

      <View style={styles.tipsCard}>
        <Text style={styles.tipsTitle}>For best results</Text>
        {[
          'Lay the report on a flat surface',
          'Use natural or overhead lighting',
          'Ensure all values and units are visible',
          'Avoid shadows or glare on the paper',
        ].map((tip) => (
          <Text key={tip} style={styles.tipItem}>
            • {tip}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  infoBanner: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#e0f4ff',
    borderRadius: 14,
    padding: 14,
    alignItems: 'flex-start',
  },
  infoText: { flex: 1, fontFamily: FONT.medium, fontSize: 13, lineHeight: 19, color: '#0c4a6e' },
  heroCard: {
    backgroundColor: C.surfaceContainerLowest,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: C.outlineVariant,
    borderStyle: 'dashed',
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  recommendedBadge: {
    alignSelf: 'flex-end',
    backgroundColor: '#dcfce7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  recommendedText: { fontFamily: FONT.bold, fontSize: 9, color: '#16a34a', letterSpacing: 0.5 },
  cameraCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: C.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { fontFamily: FONT.bold, fontSize: 18, color: C.onSurface, textAlign: 'center' },
  heroSub: {
    fontFamily: FONT.medium,
    fontSize: 14,
    lineHeight: 20,
    color: C.onSurfaceVariant,
    textAlign: 'center',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 999,
    marginTop: 8,
    width: '100%',
    justifyContent: 'center',
  },
  primaryBtnText: { fontFamily: FONT.bold, fontSize: 16, color: C.onPrimary },
  btnDisabled: { opacity: 0.6 },
  orText: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: C.onSurfaceVariant,
    textAlign: 'center',
  },
  secondaryRow: { flexDirection: 'row', gap: 12 },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: C.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: C.outlineVariant,
    borderRadius: 14,
    paddingVertical: 14,
  },
  secondaryBtnText: { fontFamily: FONT.bold, fontSize: 14, color: C.onSurface },
  tipsCard: {
    backgroundColor: C.secondaryFixed,
    borderRadius: 14,
    padding: 16,
    gap: 6,
  },
  tipsTitle: { fontFamily: FONT.bold, fontSize: 14, color: C.secondary },
  tipItem: { fontFamily: FONT.medium, fontSize: 13, color: C.onSurface, lineHeight: 19 },
});
