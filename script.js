(function () {
  'use strict';

  const STORAGE_KEY = 'mamacare_tasks';
  const ALARM_STORAGE_KEY = 'mamacare_alarms';

  let tasks = [];
  let alarms = [];
  let currentFilter = 'all';

  const taskInput = document.getElementById('taskInput');
  const addTaskBtn = document.getElementById('addTaskBtn');
  const taskList = document.getElementById('taskList');
  const totalTasksEl = document.getElementById('totalTasks');
  const completedTasksEl = document.getElementById('completedTasks');
  const pendingTasksEl = document.getElementById('pendingTasks');

  const chatInput = document.getElementById('chatInput');
  const chatSendBtn = document.getElementById('chatSendBtn');
  const chatMessages = document.getElementById('chatMessages');

  const alarmTitle = document.getElementById('alarmTitle');
  const alarmDateTime = document.getElementById('alarmDateTime');
  const alarmRepeat = document.getElementById('alarmRepeat');
  const setAlarmBtn = document.getElementById('setAlarmBtn');
  const alarmItems = document.getElementById('alarmItems');

  const filterBtns = document.querySelectorAll('.filter-btn');
  const aiToggle = document.getElementById('aiToggle');
  const aiBody = document.getElementById('aiBody');
  const alarmToggle = document.getElementById('alarmToggle');
  const alarmBody = document.getElementById('alarmBody');

  const suggestionChips = document.querySelectorAll('.chip');

  const AI_KNOWLEDGE = {
    'suggest work tasks': [
      'Reply to work emails',
      'Review project documents',
      'Prepare presentation for tomorrow',
      'Update task tracker',
      'Attend team standup meeting',
      'Complete timesheet',
      'Research for upcoming project',
      'Write weekly report',
      'Organize digital files',
      'Plan next week schedule',
    ],
    'suggest baby care tasks': [
      'Breastfeeding or pumping session',
      'Diaper change',
      'Baby tummy time (10-15 min)',
      'Prepare baby food',
      'Check baby sleep schedule',
      'Baby bath time',
      'Read a story to baby',
      'Take baby for a walk',
      'Burp baby after feeding',
      'Prepare baby bottles',
    ],
    'how to balance work and baby': [
      'Create a daily schedule with dedicated work blocks and baby care blocks.',
      'Use baby nap times for focused deep work sessions.',
      'Set realistic daily goals - both for work and baby care.',
      'Have a dedicated workspace and communicate boundaries with your team.',
      'Prepare everything for baby before your work block starts.',
      'Use a baby carrier for hands-free soothing while working.',
      'Batch feed and pump to create predictable breaks.',
      'Don\'t forget to schedule breaks for yourself too.',
      'Use the "Pomodoro technique": 25 min work, 5 min baby check.',
      'Communicate with your employer about your flexible schedule needs.',
    ],
    'self care tips': [
      'Take a 10-minute mindfulness break while baby naps.',
      'Stay hydrated - keep a water bottle near your nursing station.',
      'Eat nutritious snacks throughout the day.',
      'Stretch for 5 minutes between tasks to avoid back pain.',
      'Take a warm shower or bath when you can.',
      'Connect with other nursing mothers online for support.',
      'Get some fresh air - even 5 minutes on the balcony helps.',
      'Practice deep breathing when feeling overwhelmed.',
      'Ask for help from family when you need it.',
      'Remember: a happy mama means a happy baby. Self-care is not selfish.',
    ],
  };

  const DEFAULT_RESPONSES = [
    'That sounds important! I\'d recommend adding it as a task with a deadline.',
    'Have you considered breaking this into smaller steps? I can help you plan.',
    'Remember to take care of yourself too while managing tasks!',
    'Would you like me to suggest some related tasks to help you get started?',
    'Great thinking! Staying organized helps both work and baby care.',
    'If you\'re feeling overwhelmed, try the "3 most important things" rule.',
    'Don\'t forget to set a reminder for this using the alarm clock feature!',
    'You\'re doing amazing, mama! Keep up the great work!',
  ];

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function loadFromStorage() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      tasks = stored ? JSON.parse(stored) : [];
    } catch {
      tasks = [];
    }

    try {
      const stored = localStorage.getItem(ALARM_STORAGE_KEY);
      alarms = stored ? JSON.parse(stored) : [];
    } catch {
      alarms = [];
    }
  }

  function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  function saveAlarms() {
    localStorage.setItem(ALARM_STORAGE_KEY, JSON.stringify(alarms));
  }

  function getCategory(text) {
    const lower = text.toLowerCase();
    const babyKeywords = ['baby', 'feed', 'nurse', 'pump', 'diaper', 'nap', 'sleep', 'burp', 'bath', 'story', 'walk', 'tummy', 'bottle', 'breastfeed', 'latch'];
    const workKeywords = ['meeting', 'email', 'report', 'deadline', 'call', 'project', 'presentation', 'documents', 'standup', 'client', 'timesheet', 'research', 'review'];

    const babyScore = babyKeywords.filter(k => lower.includes(k)).length;
    const workScore = workKeywords.filter(k => lower.includes(k)).length;

    if (babyScore > workScore) return 'baby';
    if (workScore > babyScore) return 'work';
    return 'personal';
  }

  function renderTasks() {
    const filtered = tasks.filter(task => {
      if (currentFilter === 'pending') return !task.completed;
      if (currentFilter === 'completed') return task.completed;
      return true;
    });

    if (filtered.length === 0) {
      taskList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${currentFilter === 'completed' ? '&#x2705;' : '&#x1F4CB;'}</div>
          <p>${currentFilter === 'all' ? 'No tasks yet. Add your first task above!' : currentFilter === 'completed' ? 'No completed tasks yet.' : 'All tasks are done! Great job!'}</p>
        </div>
      `;
    } else {
      taskList.innerHTML = filtered.map(task => {
        const badge = getCategory(task.text);
        const badgeLabel = badge === 'baby' ? 'Baby' : badge === 'work' ? 'Work' : 'Personal';
        return `
          <div class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
            <div class="task-check ${task.completed ? 'done' : ''}" data-action="toggle">${task.completed ? '&#x2713;' : ''}</div>
            <span class="task-text">${escapeHtml(task.text)}</span>
            <span class="task-badge badge-${badge}">${badgeLabel}</span>
            <button class="task-delete" data-action="delete" title="Delete task">&times;</button>
          </div>
        `;
      }).join('');
    }

    updateStats();
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    totalTasksEl.textContent = total;
    completedTasksEl.textContent = completed;
    pendingTasksEl.textContent = pending;
  }

  function addTask(text) {
    text = text.trim();
    if (!text) return false;

    const task = {
      id: generateId(),
      text,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    tasks.unshift(task);
    saveTasks();
    renderTasks();
    return true;
  }

  function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      saveTasks();
      renderTasks();
    }
  }

  function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
  }

  function setFilter(filter) {
    currentFilter = filter;
    filterBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === filter);
    });
    renderTasks();
  }

  function addAIMessage(text, isUser = false, extra = null) {
    const div = document.createElement('div');
    div.className = `message ${isUser ? 'user' : 'ai'}`;

    if (isUser) {
      div.innerHTML = `
        <div class="msg-content"><p>${escapeHtml(text)}</p></div>
      `;
    } else {
      div.innerHTML = `
        <span class="msg-icon">${extra === 'alarm' ? '&#x23F0;' : '&#x2728;'}</span>
        <div class="msg-content">${text}</div>
      `;
    }

    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function getAIResponse(query) {
    const lower = query.toLowerCase().trim();

    if (lower.includes('suggest') && lower.includes('work')) {
      const items = AI_KNOWLEDGE['suggest work tasks'];
      const picked = items.sort(() => Math.random() - 0.5).slice(0, 5);
      return `<p>Here are some work task suggestions for you:</p><ul>${picked.map(i => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`;
    }

    if (lower.includes('suggest') && (lower.includes('baby') || lower.includes('care'))) {
      const items = AI_KNOWLEDGE['suggest baby care tasks'];
      const picked = items.sort(() => Math.random() - 0.5).slice(0, 5);
      return `<p>Here are some baby care suggestions:</p><ul>${picked.map(i => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`;
    }

    if ((lower.includes('suggest') || lower.includes('task idea')) && !lower.includes('baby') && !lower.includes('work')) {
      const allIdeas = [
        ...AI_KNOWLEDGE['suggest work tasks'],
        ...AI_KNOWLEDGE['suggest baby care tasks'],
      ];
      const picked = allIdeas.sort(() => Math.random() - 0.5).slice(0, 5);
      return `<p>Here are some task ideas:</p><ul>${picked.map(i => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`;
    }

    if (lower.includes('balance') || lower.includes('work and baby') || lower.includes('work life')) {
      const items = AI_KNOWLEDGE['how to balance work and baby'];
      const picked = items.sort(() => Math.random() - 0.5).slice(0, 4);
      return `<p>Balancing work and baby is challenging but possible! Here are some tips:</p><ul>${picked.map(i => `<li>${escapeHtml(i)}</li>`).join('')}</ul><br><p>Would you like more specific advice on any of these?</p>`;
    }

    if (lower.includes('self care') || lower.includes('self-care') || lower.includes('me time')) {
      const items = AI_KNOWLEDGE['self care tips'];
      const picked = items.sort(() => Math.random() - 0.5).slice(0, 4);
      return `<p>Self-care is essential, mama! Here are some tips:</p><ul>${picked.map(i => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`;
    }

    if (lower.includes('schedule') || lower.includes('routine') || lower.includes('daily')) {
      return `<p>A great daily schedule for nursing mothers might look like:</p>
        <ul>
          <li><strong>Early morning:</strong> Feed baby, personal time</li>
          <li><strong>Morning nap:</strong> Deep work block 1 (90 min)</li>
          <li><strong>Midday:</strong> Baby care, lunch, pump</li>
          <li><strong>Afternoon nap:</strong> Deep work block 2 (90 min)</li>
          <li><strong>Late afternoon:</strong> Emails, lighter tasks</li>
          <li><strong>Evening:</strong> Family time, prepare for next day</li>
        </ul>
        <p>Adjust based on your baby's unique pattern!</p>`;
    }

    if (lower.includes('hello') || lower.includes('hi ') || lower.includes('hey')) {
      return `<p>Hello, super mama! How can I help you today? Here's what I can do:</p>
        <ul>
          <li>Suggest work or baby care tasks</li>
          <li>Give work-life balance tips</li>
          <li>Share self-care ideas</li>
          <li>Help you plan your daily schedule</li>
        </ul>`;
    }

    if (lower.includes('thank')) {
      return `<p>You're welcome, mama! You're doing an amazing job. Remember, every small step counts. Is there anything else I can help with?</p>`;
    }

    if (lower.includes('help') || lower.includes('what can you')) {
      return `<p>I'm your personal AI assistant for work-from-home nursing mamas! I can:</p>
        <ul>
          <li>Suggest work tasks and baby care tasks for your to-do list</li>
          <li>Give tips on balancing work and baby</li>
          <li>Provide self-care reminders and ideas</li>
          <li>Help you build a daily schedule</li>
          <li>Type \`@add [task]\` to directly add a task from chat!</li>
        </ul>
        <p>Just ask me anything!</p>`;
    }

    if (lower.includes('tired') || lower.includes('exhausted') || lower.includes('overwhelm')) {
      return `<p>I hear you, mama. It's completely normal to feel tired — you're doing the work of two full-time jobs! Here's what helps:</p>
        <ul>
          <li>Focus on just the 3 most important tasks today</li>
          <li>Nap when the baby naps (even 15 minutes helps!)</li>
          <li>Ask your partner or family for specific help</li>
          <li>Lower your standards — "good enough" is perfectly fine</li>
          <li>Remember: this phase is temporary, and you're stronger than you know</li>
        </ul>`;
    }

    if (lower.includes('pump') || lower.includes('pumping') || lower.includes('milk')) {
      return `<p>Pumping tips for working from home:</p>
        <ul>
          <li>Set a regular pumping schedule (every 3-4 hours)</li>
          <li>Block your calendar for pump breaks</li>
          <li>Keep pump parts clean and ready</li>
          <li>Stay hydrated — drink water while you pump</li>
          <li>Look at baby photos or videos to help with letdown</li>
          <li>Use the alarm feature to remind you of pumping sessions!</li>
        </ul>`;
    }

    if (lower.includes('sleep') || (lower.includes('baby') && lower.includes('sleep'))) {
      return `<p>Baby sleep tips for nursing mothers:</p>
        <ul>
          <li>Watch for tired cues: yawning, rubbing eyes, fussiness</li>
          <li>Create a consistent bedtime routine</li>
          <li>Try to nap when the baby naps</li>
          <li>Consider a baby carrier for contact naps while you work</li>
          <li>Remember: every baby is different — do what works for yours</li>
        </ul>`;
    }

    if (lower.includes('meal') || lower.includes('food') || lower.includes('eat')) {
      return `<p>Quick nutrition tips for nursing mamas:</p>
        <ul>
          <li>Keep easy snacks nearby: nuts, fruit, yogurt, granola bars</li>
          <li>Prep overnight oats or smoothie ingredients the night before</li>
          <li>Batch cook meals on weekends</li>
          <li>Stay hydrated — aim for 8-10 glasses of water daily</li>
          <li>Don't skip meals — set an alarm if you get busy!</li>
        </ul>`;
    }

    return `<p>${DEFAULT_RESPONSES[Math.floor(Math.random() * DEFAULT_RESPONSES.length)]}</p>`;
  }

  function handleChat(query) {
    query = query.trim();
    if (!query) return;

    addAIMessage(query, true);

    const addMatch = query.match(/^@add\s+(.+)/i);
    if (addMatch) {
      const taskText = addMatch[1].trim();
      if (addTask(taskText)) {
        setTimeout(() => {
          addAIMessage(`<p>Added "<strong>${escapeHtml(taskText)}</strong>" to your task list! You've got this, mama! &#x1F31F;</p>`, false);
        }, 300);
      }
      return;
    }

    const response = getAIResponse(query);
    setTimeout(() => {
      addAIMessage(response, false);
    }, 400 + Math.random() * 300);

    chatInput.value = '';
  }

  function renderAlarms() {
    if (alarms.length === 0) {
      alarmItems.innerHTML = '<p style="color: #aaa; font-size: 0.85rem;">No reminders set yet.</p>';
      return;
    }

    alarms.sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));

    alarmItems.innerHTML = alarms.map(alarm => {
      const d = new Date(alarm.dateTime);
      const dateStr = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      const timeStr = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      return `
        <div class="alarm-item" data-id="${alarm.id}">
          <div class="alarm-info">
            <span class="alarm-title">${escapeHtml(alarm.title)}</span>
            <span class="alarm-time">${dateStr} at ${timeStr} ${alarm.repeat !== 'none' ? '(' + alarm.repeat + ')' : ''}</span>
          </div>
          <button class="alarm-delete" data-action="delete-alarm">&times;</button>
        </div>
      `;
    }).join('');
  }

  function addAlarm(title, dateTime, repeat) {
    if (!title.trim() || !dateTime) return false;

    const d = new Date(dateTime);
    if (d <= new Date()) {
      alert('Please select a future date and time.');
      return false;
    }

    const alarm = {
      id: generateId(),
      title: title.trim(),
      dateTime,
      repeat,
      triggered: false,
    };

    alarms.push(alarm);
    saveAlarms();
    renderAlarms();

    alarmTitle.value = '';
    alarmDateTime.value = '';
    alarmRepeat.value = 'none';

    return true;
  }

  function deleteAlarm(id) {
    alarms = alarms.filter(a => a.id !== id);
    saveAlarms();
    renderAlarms();
  }

  function checkAlarms() {
    const now = new Date();

    alarms.forEach(alarm => {
      if (alarm.triggered) return;

      const alarmTime = new Date(alarm.dateTime);
      if (now >= alarmTime) {
        alarm.triggered = true;

        if (alarm.repeat === 'daily') {
          const next = new Date(alarmTime);
          next.setDate(next.getDate() + 1);
          alarm.dateTime = next.toISOString();
          alarm.triggered = false;
        } else if (alarm.repeat === 'weekly') {
          const next = new Date(alarmTime);
          next.setDate(next.getDate() + 7);
          alarm.dateTime = next.toISOString();
          alarm.triggered = false;
        }

        notifyAlarm(alarm.title);
      }
    });

    saveAlarms();
    renderAlarms();
  }

  function notifyAlarm(title) {
    const sound = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACAf39/f3+AgH9/f39/gIB/f39/f4CAf39/f3+AgH9/f39/gIB/f39/f4B/f39/f4B/f39/f4B/f39/f4B/f39/gH9/f39/gIB/f39/f4CAf39/f3+AgH9/f3+AgIB/f39/gICAf39/f4CAgH9/f3+AgIB/f39/gICAf39/f4B/f39/gICAgICAgIB/f39/gICAf39/f4CAgH9/f3+AgH9/f39/gIB/f39/gIB/f39/f4CAf39/f3+AgH9/f39/gIB/f39/f3+AgH9/f3+AgIB/f39/gICAf39/f4CAgH9/f3+AgIB/f39/gICAf39/f4CAgH9/f3+AgICAf39/gICAf39/f4CAgH9/f3+AgIB/f39/gICAf39/f4CAgH9/f3+AgH9/f39/gIB/f39/gICAf39/f4CAf39/f3+AgH9/f39/gIB/f39/f4B/f39/f4B/f39/f4B/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f39/gH9/f39/gH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f3+AgH9/f39/gH9/f39/gH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f39/gH9/f3+AgH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f3+AgH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f3+AgH9/f3+AgH9/f3+AgH9/f39/gIB/f39/f4CAf39/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f3+AgH9/f3+AgH9/f3+AgH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f3+AgH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f3+AgH9/f3+AgH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39/gH9/f39');
    sound.volume = 0.5;
    sound.play().catch(() => {});

    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('MamaCare Reminder', {
        body: title,
        icon: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="%23e91e63"/><text x="50" y="65" text-anchor="middle" fill="white" font-size="40">&#x1F476;</text></svg>',
      });
    }

    const toast = document.createElement('div');
    toast.style.cssText = `
      position: fixed; bottom: 20px; right: 20px; background: #D95D39;
      color: white; padding: 16px 24px; border-radius: 12px; font-size: 0.95rem;
      font-family: 'Nunito', sans-serif; font-weight: 600; box-shadow: 0 4px 20px rgba(0,0,0,0.15); z-index: 1000;
      animation: slideIn 0.3s ease; max-width: 320px;
    `;
    toast.textContent = `⏰ ${title}`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.3s'; setTimeout(() => toast.remove(), 300); }, 5000);

    addAIMessage(`<p>&#x23F0; <strong>Reminder:</strong> ${escapeHtml(title)}</p>`, false, 'alarm');
  }

  function init() {
    loadFromStorage();

    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    const now = new Date();
    const localISO = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    alarmDateTime.min = localISO;
    alarmDateTime.value = localISO;

    renderTasks();
    renderAlarms();

    setAlarmBtn.addEventListener('click', () => {
      addAlarm(alarmTitle.value, alarmDateTime.value, alarmRepeat.value);
    });

    addTaskBtn.addEventListener('click', () => {
      const text = taskInput.value.trim();
      if (addTask(text)) {
        taskInput.value = '';
        taskInput.focus();
      } else {
        taskInput.focus();
      }
    });

    taskInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        addTaskBtn.click();
      }
    });

    taskList.addEventListener('click', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target) return;

      const taskItem = target.closest('.task-item');
      if (!taskItem) return;

      const id = taskItem.dataset.id;
      const action = target.dataset.action;

      if (action === 'toggle') {
        toggleTask(id);
      } else if (action === 'delete') {
        deleteTask(id);
      }
    });

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => setFilter(btn.dataset.filter));
    });

    chatSendBtn.addEventListener('click', () => handleChat(chatInput.value));
    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') chatSendBtn.click();
    });

    suggestionChips.forEach(chip => {
      chip.addEventListener('click', () => {
        suggestionChips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        handleChat(chip.dataset.query);
      });
    });

    aiToggle.addEventListener('click', () => {
      aiBody.classList.toggle('hidden');
      aiToggle.classList.toggle('collapsed');
    });

    alarmToggle.addEventListener('click', () => {
      alarmBody.classList.toggle('hidden');
      alarmToggle.classList.toggle('collapsed');
    });

    alarmItems.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action="delete-alarm"]');
      if (btn) {
        const item = btn.closest('.alarm-item');
        if (item) deleteAlarm(item.dataset.id);
      }
    });

    setInterval(checkAlarms, 30000);
    checkAlarms();

    setInterval(() => {
      const now = new Date();
      const localISO = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      alarmDateTime.min = localISO;
    }, 60000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
