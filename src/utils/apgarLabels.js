export const APGAR_CATEGORY_META = [
  {
    id: 'appearance',
    standard: 'Color',
    slash: 'Color / Appearance',
    compactStandard: 'Color',
    compactSlash: 'Color / App.',
  },
  {
    id: 'pulse',
    standard: 'Heart Rate',
    slash: 'Heart Rate / Pulse',
    compactStandard: 'Pulse',
    compactSlash: 'HR / Pulse',
  },
  {
    id: 'grimace',
    standard: 'Reflex',
    slash: 'Reflex / Reflex Stimulation',
    compactStandard: 'Reflex',
    compactSlash: 'Reflex / Grimace',
  },
  {
    id: 'activity',
    standard: 'Muscle Tone',
    slash: 'Muscle Tone / Activity',
    compactStandard: 'Tone',
    compactSlash: 'Tone / Activity',
  },
  {
    id: 'respiration',
    standard: 'Breathing',
    slash: 'Breathing / Respiration',
    compactStandard: 'Breathing',
    compactSlash: 'Breath / Resp.',
  },
];

export function getApgarCategoryLabel(categoryId, style = 'STANDARD', variant = 'default') {
  const item = APGAR_CATEGORY_META.find((c) => c.id === categoryId);
  if (!item) return categoryId;
  const isSlash = style === 'SLASH';
  if (variant === 'compact') {
    return isSlash ? item.compactSlash : item.compactStandard;
  }
  return isSlash ? item.slash : item.standard;
}