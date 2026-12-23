const pad = (n) => String(n).padStart(2, '0');

// Wall-clock parts of a timestamp in the given zone (device zone when omitted)
function zonedParts(ts, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timeZone || undefined,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(ts));
  return Object.fromEntries(parts.map((p) => [p.type, Number(p.value)]));
}

export function splitTimestampParts(ts, timeZone) {
  const p = zonedParts(ts || Date.now(), timeZone);
  return {
    dateStr: `${p.year}-${pad(p.month)}-${pad(p.day)}`,
    timeStr: `${pad(p.hour)}:${pad(p.minute)}`,
  };
}

export function combineTimestampParts(dateStr, timeStr, timeZone) {
  if (!dateStr || !timeStr) return NaN;
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hours, minutes] = timeStr.split(':').map(Number);
  const wallClock = Date.UTC(year, month - 1, day, hours, minutes);

  // Correct by the zone's offset; the second pass settles daylight saving changes
  let ts = wallClock;
  for (let i = 0; i < 2; i += 1) {
    const p = zonedParts(ts, timeZone);
    ts += wallClock - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  }
  return ts;
}

const sameMinute = (a, b) => Math.floor(a / 60000) === Math.floor(b / 60000);

// Pickers only have minutes. If Body Out lands in the same minute as Head Out,
// use the Head Out time rather than a few seconds before it.
export function alignToHeadOut(fieldKey, ts, headOutTs) {
  if (fieldKey === 'bodyOut' && ts && headOutTs && ts < headOutTs && sameMinute(ts, headOutTs)) {
    return headOutTs;
  }
  return ts;
}

export function getBirthOrderError(fieldKey, ts, headOutTs, bodyOutTs) {
  if (!ts) return '';
  if (fieldKey === 'headOut' && bodyOutTs && ts > bodyOutTs) {
    return 'Head Out must be before Body Out.';
  }
  if (fieldKey === 'bodyOut' && headOutTs && alignToHeadOut(fieldKey, ts, headOutTs) < headOutTs) {
    return 'Body Out must be after Head Out.';
  }
  return '';
}
