import {
  HABITS,
  applicationCountForDay,
  calendarWeeks,
  currentStreak,
  dateKey,
  germanCompletionDays,
  isValidApplication,
  isValidGermanPractice,
  longestStreakInWeek,
  readTrackerState,
  startOfWeek,
  weekDays,
} from './habit-data.js';

const storageKey = 'morning-habits-v1';
const today = new Date();
const todayKey = dateKey(today);
const savedState = readTrackerState(window.localStorage, storageKey);
let completions = savedState.completions;
let applications = savedState.applications;
let activityMinutes = savedState.activityMinutes;
let germanPractices = savedState.germanPractices;
let letterDays = savedState.letterDays;
let waterGlasses = savedState.waterGlasses;
let classDays = savedState.classDays;
const applicationDates = () => [...new Set(applications.map(({ date }) => date))].sort();
const completionDays = (habitId) => habitId === 'applications'
  ? applicationDates()
  : habitId === 'deutsch'
    ? germanCompletionDays(completions.deutsch, germanPractices, classDays)
    : completions[habitId];
let displayedMonth = new Date(today.getFullYear(), today.getMonth(), 1, 12);
let selectedWeekStart = startOfWeek(today);

const dateLabel = document.querySelector('#today-label');
const progressLabel = document.querySelector('#progress-label');
const progressBar = document.querySelector('#progress-bar');
const monthLabel = document.querySelector('#month-label');
const monthGrid = document.querySelector('#month-grid');
const weekLabel = document.querySelector('#selected-week-label');
const weekPanel = document.querySelector('#week-panel');
const saveStatus = document.querySelector('#save-status');
const applicationDialog = document.querySelector('#application-dialog');
const applicationForm = document.querySelector('#application-form');
const applicationDateLabel = document.querySelector('#application-date-label');
const applicationList = document.querySelector('#application-list');
let applicationDate = todayKey;
const activityDialog = document.querySelector('#activity-dialog');
const activityForm = document.querySelector('#activity-form');
const activityTitle = document.querySelector('#activity-dialog-title');
const activityDateLabel = document.querySelector('#activity-date-label');
const activityComplete = document.querySelector('#activity-complete');
const activityMinutesInput = document.querySelector('#activity-minutes');
let activityHabitId = 'walk';
let activityDate = todayKey;
const germanDialog = document.querySelector('#german-dialog');
const germanForm = document.querySelector('#german-form');
const germanDateLabel = document.querySelector('#german-date-label');
const germanPracticeList = document.querySelector('#german-practice-list');
const germanComplete = document.querySelector('#german-complete');
const germanCompleteNote = document.querySelector('#german-complete-note');
const letterWritten = document.querySelector('#letter-written');
let germanDate = todayKey;
const classAttended = document.querySelector('#class-attended');
const waterDialog = document.querySelector('#water-dialog');
const waterForm = document.querySelector('#water-form');
const waterDateLabel = document.querySelector('#water-date-label');
const waterComplete = document.querySelector('#water-complete');
const waterGlassesInput = document.querySelector('#water-glasses');
let waterDate = todayKey;

const fullDate = new Intl.DateTimeFormat(undefined, {
  weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
});
const monthDate = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
const shortWeekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
const dayNumber = new Intl.DateTimeFormat(undefined, { day: 'numeric' });

dateLabel.textContent = fullDate.format(today);

function save() {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify({
      completions, applications, activityMinutes, germanPractices, letterDays,
      waterGlasses, classDays,
    }));
    saveStatus.textContent = 'Saved on this device';
  } catch {
    saveStatus.textContent = 'Could not save on this device';
  }
}

function toggleCompletion(habitId, key) {
  const done = completions[habitId];
  completions[habitId] = done.includes(key)
    ? done.filter((item) => item !== key)
    : [...done, key].sort();
  save();
  render();
}

function renderApplications() {
  applicationDateLabel.textContent = fullDate.format(new Date(`${applicationDate}T12:00:00`));
  const records = applications.filter(({ date }) => date === applicationDate);
  if (!records.length) {
    const empty = document.createElement('p');
    empty.className = 'application-empty';
    empty.textContent = 'No applications added for this day yet.';
    applicationList.replaceChildren(empty);
    return;
  }

  applicationList.replaceChildren(...records.map((application) => {
    const item = document.createElement('article');
    item.className = 'application-record';
    const company = document.createElement('strong');
    company.textContent = application.company;
    const contact = document.createElement('span');
    contact.textContent = application.contact;
    const link = document.createElement('a');
    link.href = application.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Open application';
    item.append(company, contact, link);
    return item;
  }));
}

function openApplications(date) {
  applicationDate = date;
  applicationForm.reset();
  renderApplications();
  applicationDialog.showModal();
  applicationForm.querySelector('input[name="company"]').focus();
}

function renderActivityDialog() {
  const isWalk = activityHabitId === 'walk';
  activityTitle.textContent = isWalk ? 'Walking details' : 'Exercise details';
  activityDateLabel.textContent = fullDate.format(new Date(`${activityDate}T12:00:00`));
  activityComplete.checked = completions[activityHabitId].includes(activityDate);
  activityMinutesInput.value = activityMinutes[activityHabitId][activityDate] || '';
}

function openActivity(habitId, date) {
  activityHabitId = habitId;
  activityDate = date;
  renderActivityDialog();
  activityDialog.showModal();
}

function renderWaterDialog() {
  waterDateLabel.textContent = fullDate.format(new Date(`${waterDate}T12:00:00`));
  waterComplete.checked = completions.water.includes(waterDate);
  waterGlassesInput.value = Object.hasOwn(waterGlasses, waterDate) ? waterGlasses[waterDate] : '';
}

function openWater(date) {
  waterDate = date;
  renderWaterDialog();
  waterDialog.showModal();
}

function renderGermanDialog() {
  germanDateLabel.textContent = fullDate.format(new Date(`${germanDate}T12:00:00`));
  const records = germanPractices.filter(({ date }) => date === germanDate);
  const hasPractice = records.length > 0;
  const attended = classDays.includes(germanDate);
  germanComplete.checked = hasPractice || attended || completions.deutsch.includes(germanDate);
  germanComplete.disabled = hasPractice || attended;
  germanCompleteNote.textContent = hasPractice && attended
    ? 'Practice and class each count for this day. Remove the practice entry and uncheck class to clear it.'
    : hasPractice
      ? 'A saved practice entry counts as a completed day. Remove the entry to clear it.'
      : attended
        ? 'Class attendance counts as a completed day. Uncheck class to clear it.'
        : 'A saved score entry or attended class also counts as complete.';
  letterWritten.checked = letterDays.includes(germanDate);
  classAttended.checked = attended;

  if (!records.length) {
    const empty = document.createElement('p');
    empty.className = 'application-empty';
    empty.textContent = 'No practice scores saved for this day yet.';
    germanPracticeList.replaceChildren(empty);
    return;
  }
  germanPracticeList.replaceChildren(...records.map((practice) => {
    const item = document.createElement('article');
    item.className = 'german-practice-record';
    const label = document.createElement('strong');
    label.textContent = practice.source === 'mock-test' ? 'Mock Test' : 'Other Practice Books';
    const scores = document.createElement('span');
    scores.textContent = `Hören ${practice.hoeren} · Lesen ${practice.lesen} · Sprachbausteine ${practice.sprachbausteine}`;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove-practice-button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${label.textContent} scores`);
    remove.addEventListener('click', () => {
      germanPractices = germanPractices.filter(({ id }) => id !== practice.id);
      save();
      render();
      renderGermanDialog();
    });
    item.append(label, scores, remove);
    return item;
  }));
}

function openGerman(date) {
  germanDate = date;
  germanForm.reset();
  renderGermanDialog();
  germanDialog.showModal();
  germanForm.querySelector('select[name="source"]').focus();
}

function renderMonth() {
  monthLabel.textContent = monthDate.format(displayedMonth);
  const weekdays = document.createElement('div');
  weekdays.className = 'calendar-weekdays';
  weekdays.setAttribute('aria-hidden', 'true');
  for (const weekday of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
    const label = document.createElement('span');
    label.textContent = weekday;
    weekdays.append(label);
  }

  const rows = calendarWeeks(displayedMonth).map((days, index) => {
    const row = document.createElement('div');
    row.className = 'calendar-week-row';
    const selected = dateKey(days[0].date) === dateKey(selectedWeekStart);

    const weekButton = document.createElement('button');
    weekButton.type = 'button';
    weekButton.className = `week-select ${selected ? 'selected' : ''}`;
    weekButton.setAttribute('aria-pressed', String(selected));
    weekButton.setAttribute('aria-label', `Select week ${index + 1}, ${fullDate.format(days[0].date)} to ${fullDate.format(days[6].date)}`);
    weekButton.innerHTML = `<span>WEEK</span><strong>${index + 1}</strong>`;
    weekButton.addEventListener('click', () => {
      selectedWeekStart = days[0].date;
      render();
    });

    const dayCells = document.createElement('div');
    dayCells.className = 'calendar-days';
    for (const { key, date, inMonth } of days) {
      const completed = HABITS.filter(({ id }) => completionDays(id).includes(key));
      const cell = document.createElement('button');
      cell.type = 'button';
      const selectedDate = key === dateKey(selectedWeekStart) || (date >= selectedWeekStart && date < new Date(selectedWeekStart.getFullYear(), selectedWeekStart.getMonth(), selectedWeekStart.getDate() + 7, 12));
      cell.className = `calendar-day ${inMonth ? '' : 'outside-month'} ${key === todayKey ? 'today' : ''} ${selectedDate ? 'in-selected-week' : ''}`;
      cell.setAttribute('aria-label', `${fullDate.format(date)}${completed.length ? `, completed: ${completed.map(({ name }) => name).join(', ')}` : ', no habits completed'}`);
      cell.setAttribute('aria-pressed', String(selectedDate));
      const number = document.createElement('span');
      number.className = 'calendar-day-number';
      number.textContent = dayNumber.format(date);
      const dots = document.createElement('span');
      dots.className = 'completion-dots';
      dots.setAttribute('aria-hidden', 'true');
      for (const habit of completed) {
        const dot = document.createElement('span');
        dot.className = `completion-dot ${habit.color}`;
        dots.append(dot);
      }
      cell.append(number, dots);
      cell.addEventListener('click', () => {
        selectedWeekStart = startOfWeek(date);
        render();
      });
      dayCells.append(cell);
    }
    row.append(weekButton, dayCells);
    return row;
  });

  monthGrid.replaceChildren(weekdays, ...rows);
}

function renderSelectedWeek() {
  const days = weekDays(selectedWeekStart);
  weekLabel.textContent = `${fullDate.format(days[0].date)} – ${fullDate.format(days[6].date)}`;

  const header = document.createElement('div');
  header.className = 'week-detail-row week-detail-header';
  const habitHeading = document.createElement('span');
  habitHeading.className = 'week-habit-heading';
  habitHeading.textContent = 'Habit';
  const dayHeadings = document.createElement('div');
  dayHeadings.className = 'week-detail-days';
  for (const { date } of days) {
    const heading = document.createElement('span');
    heading.className = `week-detail-day-label ${dateKey(date) === todayKey ? 'today' : ''}`;
    heading.innerHTML = `<span>${shortWeekday.format(date)}</span><strong>${dayNumber.format(date)}</strong>`;
    dayHeadings.append(heading);
  }
  const statHeading = document.createElement('span');
  statHeading.className = 'week-stat-heading';
  statHeading.textContent = 'Best run';
  header.append(habitHeading, dayHeadings, statHeading);

  const rows = HABITS.map((habit) => {
    const done = new Set(completionDays(habit.id));
    const completedCount = days.filter(({ key }) => done.has(key)).length;
    const bestRun = longestStreakInWeek(done, days);
    const current = currentStreak(done, todayKey);
    const row = document.createElement('article');
    row.className = `week-detail-row ${habit.color}`;

    const details = document.createElement('div');
    details.className = 'week-habit';
    const icon = document.createElement('span');
    icon.className = 'habit-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = habit.emoji;
    const text = document.createElement('div');
    const name = document.createElement('h3');
    name.textContent = habit.name;
    const count = document.createElement('p');
    if (habit.id === 'applications') {
      count.textContent = `${days.reduce((total, { key }) => total + applicationCountForDay(applications, key), 0)} this week · ${current} day current streak`;
    } else if (habit.id === 'walk' || habit.id === 'exercise') {
      const minutes = days.reduce((total, { key }) => total + (activityMinutes[habit.id][key] || 0), 0);
      count.textContent = `${completedCount}/7 completed · ${minutes} min this week · ${current} day current streak`;
    } else if (habit.id === 'water') {
      const glasses = days.reduce((total, { key }) => total + (waterGlasses[key] || 0), 0);
      count.textContent = `${completedCount}/7 completed · ${glasses} glasses this week · ${current} day current streak`;
    } else if (habit.id === 'deutsch') {
      const practiceCount = germanPractices.filter(({ date }) => days.some((day) => day.key === date)).length;
      const letterCount = days.filter(({ key }) => letterDays.includes(key)).length;
      const classCount = days.filter(({ key }) => classDays.includes(key)).length;
      count.textContent = `${completedCount}/7 completed · ${practiceCount} practice${practiceCount === 1 ? '' : 's'} · ${classCount} class${classCount === 1 ? '' : 'es'} · ${letterCount} letter${letterCount === 1 ? '' : 's'} · ${current} day current streak`;
    } else {
      count.textContent = `${completedCount}/7 completed · ${current} day current streak`;
    }
    text.append(name, count);
    details.append(icon, text);

    const dayButtons = document.createElement('div');
    dayButtons.className = 'week-detail-days';
    for (const { key, date } of days) {
      const marked = done.has(key);
      const button = document.createElement('button');
      button.type = 'button';
      const applicationCount = habit.id === 'applications' ? applicationCountForDay(applications, key) : 0;
      const practiceCount = habit.id === 'deutsch' ? germanPractices.filter((practice) => practice.date === key).length : 0;
      const minutes = ['walk', 'exercise'].includes(habit.id) ? (activityMinutes[habit.id][key] || 0) : 0;
      const hasWaterCount = habit.id === 'water' && Object.hasOwn(waterGlasses, key);
      const detailHabit = ['water', 'walk', 'exercise', 'deutsch'].includes(habit.id);
      button.className = `week-check ${marked ? 'complete' : ''} ${habit.id === 'applications' ? 'application-check' : ''} ${habit.id === 'water' ? 'water-check' : ''} ${detailHabit ? 'detail-check' : ''} ${minutes || hasWaterCount ? 'has-detail-count' : ''} ${key === todayKey ? 'today' : ''}`;
      if (habit.id === 'applications' || detailHabit) button.setAttribute('aria-haspopup', 'dialog');
      else button.setAttribute('aria-pressed', String(marked));
      button.setAttribute('aria-label', habit.id === 'applications'
        ? `${applicationCount} application${applicationCount === 1 ? '' : 's'} on ${fullDate.format(date)}. Add application.`
        : habit.id === 'water'
          ? `${habit.name}, ${fullDate.format(date)}, ${hasWaterCount ? `${waterGlasses[key]} glasses recorded` : 'no glass count recorded'}, ${marked ? 'completed' : 'not completed'}. Open details.`
        : habit.id === 'deutsch'
          ? `${habit.name}, ${fullDate.format(date)}, ${practiceCount} practice entries${classDays.includes(key) ? ', class attended' : ''}${letterDays.includes(key) ? ', letter written' : ''}. Open details.`
          : ['walk', 'exercise'].includes(habit.id)
            ? `${habit.name}, ${fullDate.format(date)}, ${minutes} minutes, ${marked ? 'completed' : 'not completed'}. Open details.`
            : `${habit.name}, ${fullDate.format(date)}${marked ? ', completed' : ', not completed'}`);
      button.textContent = habit.id === 'applications'
        ? (applicationCount ? String(applicationCount) : '+')
        : habit.id === 'water'
          ? (hasWaterCount ? String(waterGlasses[key]) : (marked ? '✓' : '+'))
        : habit.id === 'deutsch'
          ? (practiceCount ? String(practiceCount) : (marked ? '✓' : '+'))
          : minutes
            ? String(minutes)
            : (marked ? '✓' : (detailHabit ? '+' : ''));
      button.addEventListener('click', () => {
        if (habit.id === 'applications') openApplications(key);
        else if (habit.id === 'water') openWater(key);
        else if (habit.id === 'deutsch') openGerman(key);
        else if (['walk', 'exercise'].includes(habit.id)) openActivity(habit.id, key);
        else toggleCompletion(habit.id, key);
      });
      dayButtons.append(button);
    }

    const stat = document.createElement('span');
    stat.className = 'best-run';
    stat.innerHTML = `<strong>${bestRun}</strong><span>day${bestRun === 1 ? '' : 's'}</span>`;
    row.append(details, dayButtons, stat);
    return row;
  });
  weekPanel.replaceChildren(header, ...rows);
}

function render() {
  const finishedToday = HABITS.filter(({ id }) => completionDays(id).includes(todayKey)).length;
  progressLabel.textContent = `${finishedToday} of ${HABITS.length} done`;
  progressBar.setAttribute('aria-valuemax', String(HABITS.length));
  progressBar.setAttribute('aria-valuenow', String(finishedToday));
  progressBar.style.width = `${finishedToday / HABITS.length * 100}%`;
  renderMonth();
  renderSelectedWeek();
  if (applicationDialog.open) renderApplications();
  if (activityDialog.open) renderActivityDialog();
  if (germanDialog.open) renderGermanDialog();
  if (waterDialog.open) renderWaterDialog();
}

document.querySelector('#previous-month').addEventListener('click', () => {
  displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() - 1, 1, 12);
  selectedWeekStart = startOfWeek(displayedMonth);
  render();
});
document.querySelector('#next-month').addEventListener('click', () => {
  displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 1, 12);
  selectedWeekStart = startOfWeek(displayedMonth);
  render();
});
document.querySelector('#current-month').addEventListener('click', () => {
  displayedMonth = new Date(today.getFullYear(), today.getMonth(), 1, 12);
  selectedWeekStart = startOfWeek(today);
  render();
});

document.querySelector('#application-close').addEventListener('click', () => applicationDialog.close());
document.querySelector('#water-close').addEventListener('click', () => waterDialog.close());
document.querySelector('#activity-close').addEventListener('click', () => activityDialog.close());
document.querySelector('#german-close').addEventListener('click', () => germanDialog.close());
applicationForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(applicationForm);
  const record = {
    id: globalThis.crypto?.randomUUID?.() || `application-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    date: applicationDate,
    company: String(formData.get('company') || '').trim(),
    contact: String(formData.get('contact') || '').trim(),
    url: String(formData.get('url') || '').trim(),
  };
  if (!isValidApplication(record)) {
    applicationForm.querySelector('input[name="url"]').setCustomValidity('Enter a full application link beginning with http:// or https://.');
    applicationForm.reportValidity();
    return;
  }
  applications = [...applications, record];
  applicationForm.reset();
  save();
  render();
  applicationForm.querySelector('input[name="company"]').focus();
});
applicationForm.querySelector('input[name="url"]').addEventListener('input', (event) => {
  event.currentTarget.setCustomValidity('');
});

waterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  completions.water = waterComplete.checked
    ? [...new Set([...completions.water, waterDate])].sort()
    : completions.water.filter((day) => day !== waterDate);
  const rawCount = waterGlassesInput.value.trim();
  if (rawCount) waterGlasses[waterDate] = Number(rawCount);
  else delete waterGlasses[waterDate];
  save();
  waterDialog.close();
  render();
});

activityForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const rawMinutes = activityMinutesInput.value.trim();
  if (activityComplete.checked && !completions[activityHabitId].includes(activityDate)) {
    completions[activityHabitId] = [...completions[activityHabitId], activityDate].sort();
  } else if (!activityComplete.checked) {
    completions[activityHabitId] = completions[activityHabitId].filter((day) => day !== activityDate);
  }
  if (rawMinutes) activityMinutes[activityHabitId][activityDate] = Number(rawMinutes);
  else delete activityMinutes[activityHabitId][activityDate];
  save();
  activityDialog.close();
  render();
});

germanComplete.addEventListener('change', () => {
  if (germanComplete.disabled) return;
  completions.deutsch = germanComplete.checked
    ? [...new Set([...completions.deutsch, germanDate])].sort()
    : completions.deutsch.filter((day) => day !== germanDate);
  save();
  render();
});
letterWritten.addEventListener('change', () => {
  letterDays = letterWritten.checked
    ? [...new Set([...letterDays, germanDate])].sort()
    : letterDays.filter((day) => day !== germanDate);
  save();
  render();
});
classAttended.addEventListener('change', () => {
  classDays = classAttended.checked
    ? [...new Set([...classDays, germanDate])].sort()
    : classDays.filter((day) => day !== germanDate);
  save();
  render();
});
germanForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(germanForm);
  const practice = {
    id: globalThis.crypto?.randomUUID?.() || `practice-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    date: germanDate,
    source: String(formData.get('source') || ''),
    hoeren: Number(formData.get('hoeren')),
    lesen: Number(formData.get('lesen')),
    sprachbausteine: Number(formData.get('sprachbausteine')),
  };
  if (!isValidGermanPractice(practice)) return;
  germanPractices = [...germanPractices, practice];
  germanForm.reset();
  save();
  render();
  germanForm.querySelector('select[name="source"]').focus();
});

render();
