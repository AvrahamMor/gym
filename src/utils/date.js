// עזרי תאריך מקומיים (לפי שעון ישראל במכשיר, לא UTC)

export function dateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// תחילת השבוע (יום ראשון) כמפתח תאריך
export function startOfWeekKey(d = new Date()) {
  const s = new Date(d);
  s.setDate(s.getDate() - s.getDay());
  return dateKey(s);
}

export function timeLabel(d = new Date()) {
  return d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
}

export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 5) return 'לילה טוב';
  if (h < 12) return 'בוקר טוב';
  if (h < 17) return 'צהריים טובים';
  if (h < 21) return 'ערב טוב';
  return 'לילה טוב';
}

export function hebrewDate(d = new Date()) {
  return d.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function shortDate(key) {
  if (!key) return '';
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
}
