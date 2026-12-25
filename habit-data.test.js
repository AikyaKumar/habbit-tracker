import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HABITS,
  applicationCountForDay,
  calendarWeeks,
  currentStreak,
  dateKey,
  germanCompletionDays,
  isValidApplication,
  isValidGermanPractice,
  isValidWaterGlasses,
  longestStreakInWeek,
  normalizeWaterGlasses,
  readTrackerState,
  startOfWeek,
  technicalCompletionDays,
  isValidTechnicalActivity,
  weekDays,
} from './habit-data.js';

test('calendar weeks use local dates and cover every date in the displayed month', () => {
  const weeks = calendarWeeks(new Date(2026, 0, 1, 8));
  assert.equal(weeks.length, 5);
  assert.equal(weeks[0][0].key, '2025-12-29');
  assert.equal(weeks.at(-1)[6].key, '2026-02-01');
  assert.equal(weeks.flat().filter(({ inMonth }) => inMonth).length, 31);
  assert.equal(dateKey(new Date(2026, 0, 3, 8)), '2026-01-03');
});

test('weeks start on Monday and include dates across month boundaries', () => {
  const week = weekDays(startOfWeek(new Date(2026, 0, 1, 8)));
  assert.deepEqual(week.map(({ key }) => key), [
    '2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01',
    '2026-01-02', '2026-01-03', '2026-01-04',
  ]);
});

test('current streak crosses month boundaries and expires after a missed day', () => {
  assert.equal(currentStreak(['2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02'], '2026-01-02'), 4);
  assert.equal(currentStreak(['2025-12-30', '2025-12-31', '2026-01-01'], '2026-01-02'), 3);
  assert.equal(currentStreak(['2025-12-30', '2025-12-31'], '2026-01-02'), 0);
  assert.equal(currentStreak([], '2026-01-02'), 0);
});

test('selected week reports the longest consecutive run in that week', () => {
  const days = weekDays(new Date(2026, 0, 5, 12));
  assert.equal(longestStreakInWeek(['2026-01-05', '2026-01-06', '2026-01-08', '2026-01-09', '2026-01-10'], days), 3);
  assert.equal(longestStreakInWeek([], days), 0);
});

test('habit list includes the seven requested daily habits', () => {
  assert.deepEqual(HABITS.map(({ id }) => id), ['water', 'applications', 'technical', 'deutsch', 'walk', 'exercise', 'read']);
});

test('technical skill entries require a name and positive whole minutes and count once per day', () => {
  const project = { id: 't1', date: '2026-01-02', type: 'project', name: 'Tracker', minutes: 45 };
  const course = { id: 't2', date: '2026-01-02', type: 'course', name: 'JavaScript', minutes: 30 };
  assert.equal(isValidTechnicalActivity(project), true);
  assert.equal(isValidTechnicalActivity({ ...project, minutes: 0 }), false);
  assert.equal(isValidTechnicalActivity({ ...project, name: ' ' }), false);
  assert.deepEqual(technicalCompletionDays([project, course]), ['2026-01-02']);
});

test('applications require company, contact details, date, and an HTTP application link', () => {
  const application = {
    id: 'a1', date: '2026-01-02', company: 'Example Co', contact: 'A. Person · person@example.com',
    url: 'https://example.com/jobs/1',
  };
  assert.equal(isValidApplication(application), true);
  assert.equal(isValidApplication({ ...application, contact: '  ' }), false);
  assert.equal(isValidApplication({ ...application, url: 'javascript:alert(1)' }), false);
  assert.equal(isValidApplication({ ...application, date: 'not-a-date' }), false);
  assert.equal(applicationCountForDay([application, { ...application, id: 'a2' }], '2026-01-02'), 2);
  assert.equal(applicationCountForDay([application], '2026-01-03'), 0);
});

test('German practice requires three non-negative scores and a recognized source', () => {
  const practice = { date: '2026-01-02', source: 'practice-books', hoeren: 12.5, lesen: 19, sprachbausteine: 8 };
  assert.equal(isValidGermanPractice(practice), true);
  assert.equal(isValidGermanPractice({ ...practice, sprachbausteine: -1 }), false);
  assert.equal(isValidGermanPractice({ ...practice, source: 'unknown' }), false);
  assert.equal(isValidGermanPractice({
    date: '2026-01-02', source: 'practice-books', testsBySection: { hoeren: [12, 14], lesen: [10], sprachbausteine: [] },
  }), true);
  assert.equal(isValidGermanPractice({
    date: '2026-01-02', source: 'practice-books', testsBySection: { hoeren: [], lesen: [], sprachbausteine: [] },
  }), false);
});

test('water glass counts are whole non-negative numbers', () => {
  assert.equal(isValidWaterGlasses(0), true);
  assert.equal(isValidWaterGlasses(8), true);
  assert.equal(isValidWaterGlasses(-1), false);
  assert.equal(isValidWaterGlasses(2.5), false);
  assert.deepEqual(normalizeWaterGlasses(3), [true, true, true, false, false, false, false, false]);
  assert.deepEqual(normalizeWaterGlasses([true, false]), [true, false, false, false, false, false, false, false]);
});

test('German class attendance and practice share one completed streak day', () => {
  const practice = { date: '2026-01-02', source: 'mock-test', hoeren: 10, lesen: 12, sprachbausteine: 9 };
  const completed = germanCompletionDays(['2026-01-01'], [practice], ['2026-01-02'], ['2026-01-03']);
  assert.deepEqual(completed, ['2026-01-01', '2026-01-02', '2026-01-03']);
  assert.equal(currentStreak(completed, '2026-01-03'), 3);
});

test('saved habit checks, application records, minutes, and German practice survive parsing', () => {
  const saved = {
    completions: { water: ['2026-01-01', '2026-01-01', 'invalid'], walk: ['2026-01-03'], exercise: ['2026-01-04'] },
    applications: [{ id: 'a1', date: '2026-01-02', company: 'Example Co', contact: 'Recruiter · r@example.com', url: 'https://example.com/jobs/1' },
      { id: 'bad', date: '2026-01-02', company: '', contact: 'Recruiter', url: 'https://example.com/jobs/2' }],
    technicalActivities: [{ id: 't1', date: '2026-01-03', type: 'project', name: 'Habit app', minutes: 50 }],
    activityMinutes: { walk: { '2026-01-03': 35, 'bad-date': 12, '2026-01-05': 0 }, exercise: { '2026-01-04': 20, '2026-01-05': 4.5 } },
    germanPractices: [
      { id: 'g1', date: '2026-01-02', source: 'mock-test', hoeren: 18, lesen: 21, sprachbausteine: 13 },
      { id: 'g2', date: '2026-01-05', source: 'practice-books', hoeren: 11, lesen: 15, sprachbausteine: 8 },
      { id: 'bad', date: '2026-01-03', source: 'mock-test', hoeren: -1, lesen: 2, sprachbausteine: 3 },
    ],
    letterDays: ['2026-01-02', 'invalid'],
    waterGlasses: { '2026-01-01': 7, '2026-01-02': 2.5, 'bad-date': 4, '2026-01-03': [true, false] },
    classDays: ['2026-01-03', 'invalid'],
    speakingDays: ['2026-01-04', 'invalid'],
  };
  const storage = { getItem: () => JSON.stringify(saved) };
  assert.deepEqual(readTrackerState(storage), {
    completions: { water: ['2026-01-01'], technical: [], deutsch: [], walk: ['2026-01-03'], exercise: ['2026-01-04'], read: [] },
    applications: [{ id: 'a1', date: '2026-01-02', company: 'Example Co', contact: 'Recruiter · r@example.com', url: 'https://example.com/jobs/1' }],
    technicalActivities: [{ id: 't1', date: '2026-01-03', type: 'project', name: 'Habit app', minutes: 50 }],
    activityMinutes: { walk: { '2026-01-03': 35 }, exercise: { '2026-01-04': 20 } },
    germanPractices: [
      { id: 'g1', date: '2026-01-02', source: 'mock-test', hoeren: 18, lesen: 21, sprachbausteine: 13 },
      { id: 'g2', date: '2026-01-05', source: 'practice-books', testsBySection: { hoeren: [11], lesen: [15], sprachbausteine: [8] } },
    ],
    letterDays: ['2026-01-02'],
    waterGlasses: {
      '2026-01-01': [true, true, true, true, true, true, true, false],
      '2026-01-03': [true, false, false, false, false, false, false, false],
    },
    classDays: ['2026-01-03'],
    speakingDays: ['2026-01-04'],
  });
  assert.deepEqual(readTrackerState({ getItem: () => '{broken' }), {
    completions: { water: [], technical: [], deutsch: [], walk: [], exercise: [], read: [] }, applications: [], technicalActivities: [],
    activityMinutes: { walk: {}, exercise: {} }, germanPractices: [], letterDays: [], waterGlasses: {}, classDays: [], speakingDays: [],
  });
});
