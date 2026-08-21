let currentMode = 'login';
let alarmInterval = null;
let audioContext = null;

function escapeHTML(str) {
  if (!str) return '';
  return String(str).replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}

function validatePassword(password) {
  const minLength = password.length >= 8;
  const hasDigit = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  return minLength && hasDigit && hasSpecial;
}

function getUsersDB() {
  try {
    return JSON.parse(localStorage.getItem('dailyflow_users_db') || '{}');
  } catch (e) {
    return {};
  }
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('dailyflow_user'));
  } catch (e) {
    return null;
  }
}

function saveUserToDB(email, name, password, verified = false) {
  const db = getUsersDB();
  db[email.toLowerCase()] = { name, password, verified };
  localStorage.setItem('dailyflow_users_db', JSON.stringify(db));
}

function initNotifications() {
  if ('Notification' in window && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
    Notification.requestPermission();
  }
}

function initAudio() { 
  if (!audioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) audioContext = new AudioCtx();
  }
  if (audioContext && audioContext.state === 'suspended') {
    audioContext.resume();
  }
}

document.addEventListener('click', () => {
  initAudio();
  initNotifications();
}, { once: true });

document.addEventListener('touchstart', () => {
  initAudio();
  initNotifications();
}, { once: true });

function triggerBackgroundNotification(title, body) {
  if ('Notification' in window && Notification.permission === 'granted') {
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready.then(registration => {
        registration.showNotification(title, {
          body,
          icon: '/icon.png',
          vibrate: [200, 100, 200],
          tag: 'dailyflow-alarm'
        });
      });
    } else {
      new Notification(title, { body, icon: '/icon.png' });
    }
  }
}

function startAlarmSequence(taskTitle) {
  initAudio();

  if (document.hidden) {
    triggerBackgroundNotification('Task Reminder', taskTitle || 'Task Due');
  }

  function playChime() {
    if (!audioContext) return;
    if (audioContext.state === 'suspended') audioContext.resume();

    const now = audioContext.currentTime;
    const osc1 = audioContext.createOscillator();
    const gain1 = audioContext.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(440, now);
    gain1.gain.setValueAtTime(0.12, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc1.connect(gain1);
    gain1.connect(audioContext.destination);
    osc1.start(now);
    osc1.stop(now + 0.25);

    const osc2 = audioContext.createOscillator();
    const gain2 = audioContext.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(659.25, now + 0.12);
    gain2.gain.setValueAtTime(0.15, now + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc2.connect(gain2);
    gain2.connect(audioContext.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.4);
  }

  playChime();
  if (alarmInterval) clearInterval(alarmInterval);
  alarmInterval = setInterval(playChime, 750);
}

function stopAlarmSequence() {
  if (alarmInterval) {
    clearInterval(alarmInterval);
    alarmInterval = null;
  }
}

const authModal = document.getElementById('auth-modal');
const openSignupBtn = document.getElementById('open-signup-btn');
const openLoginBtn = document.getElementById('open-login-btn');
const closeBtn = document.getElementById('close-btn');

const tabLogin = document.getElementById('tab-login');
const tabSignup = document.getElementById('tab-signup');
const nameGroup = document.getElementById('name-field-group');
const legalGroup = document.getElementById('legal-terms-group');
const agreeTerms = document.getElementById('agree-terms');
const submitBtn = document.getElementById('auth-submit-btn');
const authForm = document.getElementById('auth-form');
const authError = document.getElementById('auth-error');

const landingScreen = document.getElementById('landing-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const welcomeMsg = document.getElementById('welcome-msg');
const logoutBtn = document.getElementById('logout-btn');

const userMenuBtn = document.getElementById('user-menu-btn');
const userDropdown = document.getElementById('user-dropdown');
const openDeleteAccountBtn = document.getElementById('open-delete-account-btn');
const deleteModal = document.getElementById('delete-modal');
const closeDeleteBtn = document.getElementById('close-delete-btn');
const deleteAccountForm = document.getElementById('delete-account-form');
const deleteError = document.getElementById('delete-error');

const coffeeModal = document.getElementById('coffee-modal');
const openCoffeeBtn = document.getElementById('open-coffee-btn');
const closeCoffeeBtn = document.getElementById('close-coffee-btn');

const eventDateInput = document.getElementById('event-date');
const eventForm = document.getElementById('event-form');
const eventsList = document.getElementById('events-list');
const searchInput = document.getElementById('search-input');
const filterCategory = document.getElementById('filter-category');
const conflictBanner = document.getElementById('conflict-warning-banner');

const alarmModal = document.getElementById('alarm-modal');
const alarmEventTitle = document.getElementById('alarm-event-title');
const dismissAlarmBtn = document.getElementById('dismiss-alarm-btn');

const fitnessForm = document.getElementById('fitness-form');
const workoutsList = document.getElementById('workouts-list');
const fitnessLevelBadge = document.getElementById('fitness-level-badge');
const fitnessEvalText = document.getElementById('fitness-eval-text');

const todayDateObj = new Date();
const today = `${todayDateObj.getFullYear()}-${String(todayDateObj.getMonth() + 1).padStart(2, '0')}-${String(todayDateObj.getDate()).padStart(2, '0')}`;
if (eventDateInput) eventDateInput.value = today;

openSignupBtn.addEventListener('click', () => { switchTab('signup'); authModal.classList.remove('hidden'); });
openLoginBtn.addEventListener('click', () => { switchTab('login'); authModal.classList.remove('hidden'); });
closeBtn.addEventListener('click', () => authModal.classList.add('hidden'));

openCoffeeBtn.addEventListener('click', () => coffeeModal.classList.remove('hidden'));
closeCoffeeBtn.addEventListener('click', () => coffeeModal.classList.add('hidden'));

tabLogin.addEventListener('click', () => switchTab('login'));
tabSignup.addEventListener('click', () => switchTab('signup'));

userMenuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  userDropdown.classList.toggle('hidden');
});

document.addEventListener('click', () => {
  if (userDropdown) userDropdown.classList.add('hidden');
});

openDeleteAccountBtn.addEventListener('click', () => {
  userDropdown.classList.add('hidden');
  deleteError.classList.add('hidden');
  deleteAccountForm.reset();
  deleteModal.classList.remove('hidden');
});

closeDeleteBtn.addEventListener('click', () => {
  deleteModal.classList.add('hidden');
});

deleteAccountForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const currentUser = getCurrentUser();
  if (!currentUser || !currentUser.email) return;

  const passwordInput = document.getElementById('confirm-password').value;
  const db = getUsersDB();
  const user = db[currentUser.email.toLowerCase()];

  if (!user || user.password !== passwordInput) {
    deleteError.textContent = 'Incorrect password. Account deletion canceled.';
    deleteError.classList.remove('hidden');
    return;
  }

  delete db[currentUser.email.toLowerCase()];
  localStorage.setItem('dailyflow_users_db', JSON.stringify(db));

  const events = getEvents().filter(evt => evt.userEmail !== currentUser.email.toLowerCase());
  localStorage.setItem('dailyflow_events', JSON.stringify(events));

  const workouts = getWorkouts().filter(w => w.userEmail !== currentUser.email.toLowerCase());
  localStorage.setItem('dailyflow_workouts', JSON.stringify(workouts));

  localStorage.removeItem('dailyflow_user');

  deleteModal.classList.add('hidden');
  dashboardScreen.classList.add('hidden');
  landingScreen.classList.remove('hidden');
  authForm.reset();
});

function switchTab(mode) {
  currentMode = mode;
  authError.classList.add('hidden');
  const nameInput = document.getElementById('user-name');
  const titleEl = document.getElementById('auth-modal-title');

  if (mode === 'signup') {
    tabSignup.classList.add('active'); 
    tabLogin.classList.remove('active');
    nameGroup.classList.remove('hidden');
    legalGroup.classList.remove('hidden');
    if (nameInput) nameInput.required = true;
    agreeTerms.required = true;
    submitBtn.textContent = 'Create account';
    if (titleEl) titleEl.textContent = 'Create account';
  } else {
    tabLogin.classList.add('active'); 
    tabSignup.classList.remove('active');
    nameGroup.classList.add('hidden');
    legalGroup.classList.add('hidden');
    if (nameInput) nameInput.required = false;
    agreeTerms.required = false;
    submitBtn.textContent = 'Log in';
    if (titleEl) titleEl.textContent = 'Welcome back';
  }
}

function showError(msg) {
  authError.textContent = msg;
  authError.classList.remove('hidden');
}

authForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = document.getElementById('user-email').value.trim().toLowerCase();
  const password = document.getElementById('user-password').value;
  const db = getUsersDB();

  if (currentMode === 'signup') {
    const name = document.getElementById('user-name').value.trim();

    if (db[email]) {
      showError('Account already exists with this email address.');
      return;
    }

    if (!validatePassword(password)) {
      showError('Password must be at least 8 characters long and include at least 1 number and 1 special character.');
      return;
    }

    if (!agreeTerms.checked) {
      showError('You must agree to the legal terms to continue.');
      return;
    }

    saveUserToDB(email, name, password, false);
    
    localStorage.setItem('dailyflow_user', JSON.stringify({ name, email }));
    authModal.classList.add('hidden');
    loadDashboard(name);

  } else {
    const user = db[email];
    if (!user || user.password !== password) {
      showError('Invalid email or password.');
      return;
    }

    localStorage.setItem('dailyflow_user', JSON.stringify({ name: user.name, email }));
    authModal.classList.add('hidden');
    loadDashboard(user.name);
  }
});

const savedSession = getCurrentUser();
if (savedSession && savedSession.name && savedSession.email) { 
  loadDashboard(savedSession.name); 
}

function loadDashboard(name) {
  welcomeMsg.textContent = name;
  landingScreen.classList.add('hidden');
  dashboardScreen.classList.remove('hidden');

  renderMiniCalendar();
  renderEvents();
  renderWorkouts();
  startReminderEngine();
}

logoutBtn.addEventListener('click', (e) => {
  e.preventDefault();
  localStorage.removeItem('dailyflow_user');
  authForm.reset();
  dashboardScreen.classList.add('hidden');
  landingScreen.classList.remove('hidden');
});

function getEvents() {
  try {
    return JSON.parse(localStorage.getItem('dailyflow_events') || '[]');
  } catch (e) {
    return [];
  }
}

eventForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const currentUser = getCurrentUser();
  if (!currentUser || !currentUser.email) return;

  const title = document.getElementById('event-title').value.trim();
  const time = document.getElementById('event-time').value;
  const category = document.getElementById('event-category').value;
  const priority = document.getElementById('event-priority').value;
  const repeat = document.getElementById('event-repeat').value;
  const reminder = document.getElementById('event-reminder').checked;
  const date = eventDateInput.value;

  const events = getEvents();
  events.push({
    id: Date.now(), 
    userEmail: currentUser.email.toLowerCase(),
    title, time, category, priority, repeat, date, reminder, completed: false, alerted: false
  });

  localStorage.setItem('dailyflow_events', JSON.stringify(events));
  eventForm.reset();
  renderEvents();
});

eventDateInput.addEventListener('change', () => { renderMiniCalendar(); renderEvents(); });
searchInput.addEventListener('input', renderEvents);
filterCategory.addEventListener('change', renderEvents);

window.toggleComplete = function(id) {
  const currentUser = getCurrentUser();
  if (!currentUser || !currentUser.email) return;

  const events = getEvents().map(evt => {
    if (evt.id === id && evt.userEmail === currentUser.email.toLowerCase()) {
      evt.completed = !evt.completed;
    }
    return evt;
  });
  localStorage.setItem('dailyflow_events', JSON.stringify(events));
  renderEvents();
};

window.deleteEvent = function(id) {
  const currentUser = getCurrentUser();
  if (!currentUser || !currentUser.email) return;

  const events = getEvents().filter(evt => !(evt.id === id && evt.userEmail === currentUser.email.toLowerCase()));
  localStorage.setItem('dailyflow_events', JSON.stringify(events));
  renderEvents();
};

function renderMiniCalendar() {
  const grid = document.getElementById('mini-calendar');
  if (!grid || !eventDateInput.value) return;
  grid.innerHTML = '';

  const parts = eventDateInput.value.split('-');
  const selectedYear = parseInt(parts[0], 10);
  const selectedMonth = parseInt(parts[1], 10) - 1;

  const firstDay = new Date(selectedYear, selectedMonth, 1).getDay();
  const totalDays = new Date(selectedYear, selectedMonth + 1, 0).getDate();

  for (let i = 0; i < firstDay; i++) {
    grid.appendChild(document.createElement('div'));
  }

  for (let day = 1; day <= totalDays; day++) {
    const dayEl = document.createElement('div');
    const dayString = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    dayEl.className = 'cal-day';
    if (dayString === eventDateInput.value) dayEl.classList.add('active');
    if (dayString === today) dayEl.classList.add('today');
    dayEl.textContent = day;
    dayEl.onclick = () => {
      eventDateInput.value = dayString;
      renderMiniCalendar();
      renderEvents();
    };
    grid.appendChild(dayEl);
  }
}

let reminderInterval = null;
function startReminderEngine() {
  if (reminderInterval) clearInterval(reminderInterval);
  reminderInterval = setInterval(() => {
    const currentUser = getCurrentUser();
    if (!currentUser || !currentUser.email) return;

    const now = new Date();
    const currentDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const events = getEvents();
    let updated = false;

    events.forEach(evt => {
      if (
        evt.userEmail === currentUser.email.toLowerCase() &&
        evt.reminder && 
        !evt.alerted && 
        !evt.completed && 
        evt.date === currentDate && 
        evt.time === currentTime
      ) {
        evt.alerted = true;
        updated = true;
        
        alarmEventTitle.textContent = evt.title;
        alarmModal.classList.remove('hidden');
        startAlarmSequence(evt.title);
      }
    });

    if (updated) {
      localStorage.setItem('dailyflow_events', JSON.stringify(events));
    }
  }, 3000);
}

dismissAlarmBtn.addEventListener('click', () => {
  stopAlarmSequence();
  alarmModal.classList.add('hidden');
});

function checkTaskConflicts(tasks) {
  const timeCounts = {};
  const conflictingIds = new Set();

  tasks.forEach(task => {
    if (task.time && !task.completed) {
      timeCounts[task.time] = (timeCounts[task.time] || 0) + 1;
    }
  });

  tasks.forEach(task => {
    if (task.time && !task.completed && timeCounts[task.time] > 1) {
      conflictingIds.add(task.id);
    }
  });

  return conflictingIds;
}

function renderEvents() {
  const currentUser = getCurrentUser();
  if (!currentUser || !currentUser.email) {
    eventsList.innerHTML = '<li><span class="empty-state">Please log in to view tasks.</span></li>';
    conflictBanner.classList.add('hidden');
    return;
  }

  const userEmail = currentUser.email.toLowerCase();
  const [sYear, sMonth, sDay] = eventDateInput.value.split('-').map(Number);
  const selectedDate = new Date(sYear, sMonth - 1, sDay);
  
  const searchTerm = searchInput.value.toLowerCase();
  const catFilter = filterCategory.value;
  const events = getEvents();

  const filtered = events.filter(evt => {
    if (evt.userEmail !== userEmail) return false;

    const [eYear, eMonth, eDay] = evt.date.split('-').map(Number);
    const evtDate = new Date(eYear, eMonth - 1, eDay);

    let matchesDate = (evt.date === eventDateInput.value);
    if (!matchesDate && selectedDate >= evtDate) {
      if (evt.repeat === 'daily') matchesDate = true;
      if (evt.repeat === 'weekly' && selectedDate.getDay() === evtDate.getDay()) matchesDate = true;
      if (evt.repeat === 'monthly' && selectedDate.getDate() === evtDate.getDate()) matchesDate = true;
      if (evt.repeat === 'yearly' && selectedDate.getDate() === evtDate.getDate() && selectedDate.getMonth() === evtDate.getMonth()) matchesDate = true;
    }

    const matchesSearch = evt.title.toLowerCase().includes(searchTerm);
    const matchesCat = (catFilter === 'all' || evt.category === catFilter);

    return matchesDate && matchesSearch && matchesCat;
  });

  const conflictingIds = checkTaskConflicts(filtered);

  if (conflictingIds.size > 0) {
    conflictBanner.classList.remove('hidden');
  } else {
    conflictBanner.classList.add('hidden');
  }

  if (filtered.length > 0) {
    const completedCount = filtered.filter(e => e.completed).length;
    const pct = Math.round((completedCount / filtered.length) * 100);
    document.getElementById('progress-fill').style.width = `${pct}%`;
    document.getElementById('progress-text').textContent = `${pct}% completed (${completedCount}/${filtered.length})`;
  } else {
    document.getElementById('progress-fill').style.width = `0%`;
    document.getElementById('progress-text').textContent = `No tasks scheduled for this date`;
  }

  eventsList.innerHTML = filtered.length === 0 
    ? '<li><span class="empty-state">No matching tasks found.</span></li>'
    : filtered.map(e => {
        const isConflicting = conflictingIds.has(e.id);
        return `
          <li class="event-item ${e.completed ? 'completed' : ''} ${isConflicting ? 'has-conflict' : ''}">
            <div class="event-details">
              <input type="checkbox" ${e.completed ? 'checked' : ''} onclick="toggleComplete(${e.id})" aria-label="Mark completed">
              <div>
                <strong class="event-title">${escapeHTML(e.title)}</strong>
                <div class="meta-tags">
                  ${e.time ? `<span class="tag">${escapeHTML(e.time)}</span>` : ''}
                  <span class="tag">${escapeHTML(e.category)}</span>
                  <span class="tag tag-priority priority-${e.priority}">${escapeHTML(e.priority)}</span>
                  ${e.repeat !== 'none' ? `<span class="tag">Repeat: ${escapeHTML(e.repeat)}</span>` : ''}
                  ${e.reminder ? `<span class="tag">Alarm active</span>` : ''}
                  ${isConflicting ? `<span class="tag tag-conflict">Conflict</span>` : ''}
                </div>
              </div>
            </div>
            <button class="delete-btn" onclick="deleteEvent(${e.id})" aria-label="Delete task">&times;</button>
          </li>
        `;
      }).join('');
}

function getWorkouts() {
  try {
    return JSON.parse(localStorage.getItem('dailyflow_workouts') || '[]');
  } catch (e) {
    return [];
  }
}

fitnessForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const currentUser = getCurrentUser();
  if (!currentUser || !currentUser.email) return;

  const title = document.getElementById('workout-title').value.trim();
  const duration = document.getElementById('workout-duration').value;
  const type = document.getElementById('workout-type').value;

  const workouts = getWorkouts();
  const now = new Date();
  
  workouts.push({
    id: Date.now(),
    userEmail: currentUser.email.toLowerCase(),
    title,
    duration,
    type,
    date: now.toLocaleDateString()
  });

  localStorage.setItem('dailyflow_workouts', JSON.stringify(workouts));
  fitnessForm.reset();
  renderWorkouts();
});

window.deleteWorkout = function(id) {
  const currentUser = getCurrentUser();
  if (!currentUser || !currentUser.email) return;

  const workouts = getWorkouts().filter(w => !(w.id === id && w.userEmail === currentUser.email.toLowerCase()));
  localStorage.setItem('dailyflow_workouts', JSON.stringify(workouts));
  renderWorkouts();
};

function renderWorkouts() {
  const currentUser = getCurrentUser();
  if (!currentUser || !currentUser.email) {
    workoutsList.innerHTML = '<li><span class="empty-state">Log in to view workout history.</span></li>';
    return;
  }

  const userEmail = currentUser.email.toLowerCase();
  const allWorkouts = getWorkouts();
  const userWorkouts = allWorkouts.filter(w => w.userEmail === userEmail);

  const count = userWorkouts.length;
  fitnessEvalText.textContent = `${count} Workout${count === 1 ? '' : 's'} Completed`;

  if (count <= 2) {
    fitnessLevelBadge.textContent = 'Getting Started';
  } else if (count <= 6) {
    fitnessLevelBadge.textContent = 'Building Consistency';
  } else if (count <= 12) {
    fitnessLevelBadge.textContent = 'Active Performer';
  } else {
    fitnessLevelBadge.textContent = 'Fitness Elite';
  }

  workoutsList.innerHTML = userWorkouts.length === 0
    ? '<li><span class="empty-state">No workouts logged yet.</span></li>'
    : userWorkouts.map(w => `
        <li class="event-item">
          <div class="event-details">
            <div>
              <strong class="event-title">${escapeHTML(w.title)}</strong>
              <div class="meta-tags">
                <span class="tag">${escapeHTML(w.type)}</span>
                <span class="tag">${escapeHTML(String(w.duration))} mins</span>
                <span class="tag">${escapeHTML(w.date)}</span>
              </div>
            </div>
          </div>
          <button class="delete-btn" onclick="deleteWorkout(${w.id})" aria-label="Delete workout">&times;</button>
        </li>
      `).join('');
}