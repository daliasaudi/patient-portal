export const OCR_SCAN_FIELD_ORDER = [
  'cholesterol_total',
  'ldl_cholesterol',
  'hdl_cholesterol',
  'triglycerides',
  'systolic_bp',
  'diastolic_bp',
  'heart_rate',
  'hba1c',
] as const;

export type OcrPhase = 'upload' | 'scanning' | 'review';

export function confidenceLabel(confidence: number): string {
  return `${Math.round(confidence * 100)}% conf.`;
}

export function isHighConfidence(confidence: number): boolean {
  return confidence >= 0.85;
}

export function isLowConfidence(confidence: number): boolean {
  return confidence > 0 && confidence < 0.85;
}

export function formatLabFieldValue(key: string, value: number): string {
  if (key === 'hba1c') {
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  }
  return String(Math.round(value));
}

export function parseLabFieldValue(key: string, raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (Number.isNaN(num)) return null;
  return key === 'hba1c' ? num : Math.round(num);
}
