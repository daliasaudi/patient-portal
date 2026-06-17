export type RangeCategory = 'within_range' | 'elevated' | 'below_range' | 'missing';

export const RANGE_CATEGORY_LABELS: Record<RangeCategory, string> = {
  within_range: 'Within Range',
  elevated: 'Elevated',
  below_range: 'Below Range',
  missing: 'Not Detected',
};

export function categorizeByBounds(
  value: number | null | undefined,
  min: number,
  max: number
): RangeCategory {
  if (value == null || Number.isNaN(value)) return 'missing';
  if (value < min) return 'below_range';
  if (value > max) return 'elevated';
  return 'within_range';
}

/** Clinical-style targets for dashboard demo vitals. */
export function hba1cCategory(value: number): RangeCategory {
  if (value < 5.7) return 'within_range';
  if (value <= 7.0) return 'within_range'; // controlled diabetic target
  if (value <= 8.0) return 'elevated';
  return 'elevated';
}

export function bloodPressureCategory(systolic: number, diastolic: number): RangeCategory {
  if (systolic < 90 || diastolic < 60) return 'below_range';
  if (systolic >= 130 || diastolic >= 80) return 'elevated';
  return 'within_range';
}

export function heartRateCategory(bpm: number): RangeCategory {
  return categorizeByBounds(bpm, 60, 100);
}

export function bmiCategory(bmi: number): RangeCategory {
  if (bmi < 18.5) return 'below_range';
  if (bmi < 25) return 'within_range';
  if (bmi < 30) return 'elevated';
  return 'elevated';
}

export function glucoseMgDlCategory(mgDl: number): RangeCategory {
  if (mgDl < 70) return 'below_range';
  if (mgDl <= 140) return 'within_range';
  return 'elevated';
}

export function parseBloodPressure(bp: string): { systolic: number; diastolic: number } | null {
  const match = bp.match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
  if (!match) return null;
  return { systolic: Number(match[1]), diastolic: Number(match[2]) };
}

export function parseBmi(bmi: string | undefined): number | null {
  if (!bmi) return null;
  const n = Number.parseFloat(bmi);
  return Number.isNaN(n) ? null : n;
}
