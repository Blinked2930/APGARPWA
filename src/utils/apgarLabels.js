export const APGAR_CATEGORY_META = [
  {
    id: 'pulse',
    defaultLabel: 'Heart Rate',
  },
  {
    id: 'respiration',
    defaultLabel: 'Respiratory Effort',
  },
  {
    id: 'grimace',
    defaultLabel: 'Reflex Stimulation',
  },
  {
    id: 'activity',
    defaultLabel: 'Muscle Tone',
  },
  {
    id: 'appearance',
    defaultLabel: 'Color',
  },
];

export const DEFAULT_APGAR_LABELS = APGAR_CATEGORY_META.reduce((acc, item) => {
  acc[item.id] = item.defaultLabel;
  return acc;
}, {});

export function getApgarCategoryLabel(categoryId, customLabels = {}) {
  const override = customLabels?.[categoryId];
  if (typeof override === 'string' && override.trim().length > 0) {
    return override.trim();
  }
  return DEFAULT_APGAR_LABELS[categoryId] || categoryId;
}