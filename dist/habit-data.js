export const HABITS = [
  { id: 'water', name: 'Drink water', emoji: '💧', color: 'blue' },
  { id: 'applications', name: 'Num of applications', emoji: '💼', color: 'violet' },
  { id: 'technical', name: 'Technical Skills', emoji: '💻', color: 'teal' },
  { id: 'deutsch', name: 'Deutsch lernen', emoji: '😵‍💫', color: 'rose' },
  { id: 'walk', name: 'Go for a walk', emoji: '🚶', color: 'green' },
  { id: 'exercise', name: 'Exercise', emoji: '🏋️‍♀️', color: 'coral' },
  { id: 'read', name: 'Read a little', emoji: '📚', color: 'amber' },
];

export function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dateFromKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export function startOfWeek(date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const mondayOffset = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - mondayOffset);
  return start;
}

export function weekDays(weekStart) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + index, 12);
    return { key: dateKey(date), date };
  });
}

export function calendarWeeks(monthDate) {
  const first = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1, 12);
  const last = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0, 12);
  let cursor = startOfWeek(first);
  const weeks = [];

  while (cursor <= last) {
    weeks.push(weekDays(cursor));
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 7, 12);
  }
  return weeks.map((days) => days.map(({ key, date }) => ({
    key,
    date,
    inMonth: date.getMonth() === monthDate.getMonth() && date.getFullYear() === monthDate.getFullYear(),
  })));
}

export function currentStreak(completedDays, todayKey) {
  const completed = completedDays instanceof Set ? completedDays : new Set(completedDays);
  const latest = [...completed].filter((day) => day <= todayKey).sort().at(-1);
  if (!latest) return 0;

  const yesterday = dateFromKey(todayKey);
  yesterday.setDate(yesterday.getDate() - 1);
  if (latest !== todayKey && latest !== dateKey(yesterday)) return 0;

  let cursor = dateFromKey(latest);
  let streak = 0;
  while (completed.has(dateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function isValidApplication(application) {
  if (!application || typeof application !== 'object') return false;
  const { company, contact, url, date } = application;
  if (![company, contact, url].every((value) => typeof value === 'string' && value.trim())) return false;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:';
  } catch {
    return false;
  }
}

export function applicationCountForDay(applications, key) {
  return applications.filter((application) => application.date === key && isValidApplication(application)).length;
}

export function isValidGermanPractice(practice) {
  if (!practice || typeof practice !== 'object') return false;
  if (typeof practice.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(practice.date)) return false;
  if (practice.source === 'mock-test') {
    return ['hoeren', 'lesen', 'sprachbausteine'].every((field) => Number.isFinite(practice[field]) && practice[field] >= 0);
  }
  if (practice.source !== 'practice-books') return false;
  const sections = practice.testsBySection || {
    hoeren: Number.isFinite(practice.hoeren) ? [practice.hoeren] : [],
    lesen: Number.isFinite(practice.lesen) ? [practice.lesen] : [],
    sprachbausteine: Number.isFinite(practice.sprachbausteine) ? [practice.sprachbausteine] : [],
  };
  return ['hoeren', 'lesen', 'sprachbausteine'].every((section) =>
    Array.isArray(sections[section]) && sections[section].every((mark) => Number.isFinite(mark) && mark >= 0))
    && ['hoeren', 'lesen', 'sprachbausteine'].some((section) => sections[section].length > 0);
}

export function isValidWaterGlasses(count) {
  return Number.isInteger(count) && count >= 0;
}

export function germanCompletionDays(manualDays, practices, classDays, speakingDays = []) {
  return [...new Set([
    ...manualDays,
    ...practices.filter(isValidGermanPractice).map(({ date }) => date),
    ...classDays,
    ...speakingDays,
  ])].sort();
}

export function technicalCompletionDays(activities) {
  return [...new Set((Array.isArray(activities) ? activities : [])
    .filter((activity) => isValidTechnicalActivity(activity))
    .map(({ date }) => date))].sort();
}

export function isValidTechnicalActivity(activity) {
  return Boolean(activity && typeof activity === 'object'
    && typeof activity.id === 'string'
    && typeof activity.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(activity.date)
    && ['project', 'course'].includes(activity.type)
    && typeof activity.name === 'string' && activity.name.trim()
    && Number.isInteger(activity.minutes) && activity.minutes > 0);
}

export function normalizeWaterGlasses(value) {
  if (Array.isArray(value)) {
    return Array.from({ length: 8 }, (_, index) => value[index] === true);
  }
  const count = Number.isInteger(value) && value >= 0 ? Math.min(value, 8) : 0;
  return Array.from({ length: 8 }, (_, index) => index < count);
}

export function readTrackerState(storage, key = 'morning-habits-v1') {
  const empty = () => ({
    completions: Object.fromEntries(HABITS.filter(({ id }) => id !== 'applications').map(({ id }) => [id, []])),
    applications: [],
    technicalActivities: [],
    activityMinutes: { walk: {}, exercise: {} },
    germanPractices: [],
    letterDays: [],
    waterGlasses: {},
    classDays: [],
    speakingDays: [],
  });
  try {
    const parsed = JSON.parse(storage.getItem(key) || '{}');
    const rawCompletions = parsed.completions || parsed;
    const applications = (Array.isArray(parsed.applications) ? parsed.applications : [])
      .filter(isValidApplication)
      .map((application, index) => ({
        id: typeof application.id === 'string' ? application.id : `application-${index}`,
        date: application.date,
        company: application.company.trim(),
        contact: application.contact.trim(),
        url: application.url.trim(),
      }));
    const technicalActivities = (Array.isArray(parsed.technicalActivities) ? parsed.technicalActivities : [])
      .filter(isValidTechnicalActivity)
      .map((activity, index) => ({
        id: activity.id || `technical-${index}`,
        date: activity.date,
        type: activity.type,
        name: activity.name.trim(),
        minutes: activity.minutes,
      }));
    const activityMinutes = Object.fromEntries(['walk', 'exercise'].map((habitId) => {
      const saved = parsed.activityMinutes?.[habitId];
      const clean = Object.fromEntries(Object.entries(saved && typeof saved === 'object' ? saved : {})
        .filter(([day, minutes]) => /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isInteger(minutes) && minutes > 0));
      return [habitId, clean];
    }));
    const germanPractices = (Array.isArray(parsed.germanPractices) ? parsed.germanPractices : [])
      .filter(isValidGermanPractice)
      .map((practice, index) => practice.source === 'practice-books'
        ? {
            id: typeof practice.id === 'string' ? practice.id : `practice-${index}`,
            date: practice.date,
            source: practice.source,
            testsBySection: practice.testsBySection || {
              hoeren: [practice.hoeren], lesen: [practice.lesen], sprachbausteine: [practice.sprachbausteine],
            },
          }
        : {
            id: typeof practice.id === 'string' ? practice.id : `practice-${index}`,
            date: practice.date,
            source: practice.source,
            hoeren: practice.hoeren,
            lesen: practice.lesen,
            sprachbausteine: practice.sprachbausteine,
          });
    const letterDays = Array.isArray(parsed.letterDays)
      ? [...new Set(parsed.letterDays.filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day)))].sort()
      : [];
    const classDays = Array.isArray(parsed.classDays)
      ? [...new Set(parsed.classDays.filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day)))].sort()
      : [];
    const waterGlasses = Object.fromEntries(Object.entries(parsed.waterGlasses && typeof parsed.waterGlasses === 'object' ? parsed.waterGlasses : {})
      .filter(([day, value]) => /^\d{4}-\d{2}-\d{2}$/.test(day) && (Array.isArray(value) || isValidWaterGlasses(value)))
      .map(([day, value]) => [day, normalizeWaterGlasses(value)]));
    const speakingDays = Array.isArray(parsed.speakingDays)
      ? [...new Set(parsed.speakingDays.filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day)))].sort()
      : [];
    const completions = Object.fromEntries(HABITS.filter(({ id }) => id !== 'applications').map(({ id }) => [
      id,
      Array.isArray(rawCompletions[id])
        ? [...new Set(rawCompletions[id].filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day)))].sort()
        : [],
    ]));
    return { completions, applications, technicalActivities, activityMinutes, germanPractices, letterDays, waterGlasses, classDays, speakingDays };
  } catch {
    return empty();
  }
}

export function longestStreakInWeek(completedDays, days) {
  const completed = completedDays instanceof Set ? completedDays : new Set(completedDays);
  let longest = 0;
  let run = 0;
  for (const { key } of days) {
    if (completed.has(key)) {
      run += 1;
      longest = Math.max(longest, run);
    } else {
      run = 0;
    }
  }
  return longest;
}

export function readCompletions(storage, key = 'morning-habits-v1') {
  try {
    const parsed = JSON.parse(storage.getItem(key) || '{}');
    return Object.fromEntries(HABITS.map(({ id }) => [
      id,
      Array.isArray(parsed[id]) ? [...new Set(parsed[id].filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day)))].sort() : [],
    ]));
  } catch {
    return Object.fromEntries(HABITS.map(({ id }) => [id, []]));
  }
}
