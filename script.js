const STORAGE_KEY = "habitly-habits";
const THEME_KEY = "habitly-theme";

const today = new Date().toISOString().split("T")[0];

let habits = loadHabits();
let selectedEmoji = "💧";
let currentFilter = "all";

const habitForm = document.getElementById("habit-form");
const habitInput = document.getElementById("habit-input");
const habitGrid = document.getElementById("habit-grid");
const emojiPicker = document.getElementById("emoji-picker");
const formMessage = document.getElementById("form-message");
const filterContainer = document.getElementById("habit-filters");
const themeToggle = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");

// Load saved habits
function loadHabits() {
  try {
    const savedHabits = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    return savedHabits.filter(
      habit =>
        habit &&
        typeof habit.id === "string" &&
        typeof habit.name === "string" &&
        Array.isArray(habit.completedDates)
    );
  } catch (error) {
    console.error("Could not load habits:", error);
    return [];
  }
}

// Save habits
function saveHabits() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

// Format today's date
function displayDate() {
  const dateElement = document.getElementById("today");

  dateElement.textContent = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
}

// Check whether habit is completed today
function isCompletedToday(habit) {
  return habit.completedDates.includes(today);
}

// Calculate current streak
function calculateStreak(completedDates) {
  const completed = new Set(completedDates);

  let date = new Date();
  date.setHours(0, 0, 0, 0);

  const todayString = formatDate(date);

  if (!completed.has(todayString)) {
    date.setDate(date.getDate() - 1);
  }

  let streak = 0;

  while (completed.has(formatDate(date))) {
    streak++;
    date.setDate(date.getDate() - 1);
  }

  return streak;
}

// Convert date to YYYY-MM-DD
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Calculate best streak
function calculateBestStreak(completedDates) {
  const uniqueDates = [...new Set(completedDates)].sort();

  let bestStreak = 0;
  let currentStreak = 0;
  let previousDate = null;

  uniqueDates.forEach(dateString => {
    const currentDate = new Date(`${dateString}T00:00:00`);

    if (previousDate) {
      const difference =
        (currentDate - previousDate) / (1000 * 60 * 60 * 24);

      if (difference === 1) {
        currentStreak++;
      } else {
        currentStreak = 1;
      }
    } else {
      currentStreak = 1;
    }

    bestStreak = Math.max(bestStreak, currentStreak);
    previousDate = currentDate;
  });

  return bestStreak;
}

// Add new habit
habitForm.addEventListener("submit", event => {
  event.preventDefault();

  const habitName = habitInput.value.trim();

  if (!habitName) {
    formMessage.textContent = "Please enter a habit name.";
    return;
  }

  const alreadyExists = habits.some(
    habit => habit.name.toLowerCase() === habitName.toLowerCase()
  );

  if (alreadyExists) {
    formMessage.textContent = "This habit already exists.";
    return;
  }

  const newHabit = {
    id: crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now()),

    name: habitName,
    emoji: selectedEmoji,
    completedDates: []
  };

  habits.push(newHabit);

  saveHabits();

  habitInput.value = "";
  formMessage.textContent = "";

  renderAll();
  habitInput.focus();
});

// Select emoji
emojiPicker.addEventListener("click", event => {
  const button = event.target.closest(".emoji-option");

  if (!button) return;

  selectedEmoji = button.dataset.emoji;

  document.querySelectorAll(".emoji-option").forEach(option => {
    option.classList.remove("selected");
  });

  button.classList.add("selected");
});

// Complete or undo habit
function toggleHabit(id, button) {
  const habit = habits.find(item => item.id === id);

  if (!habit) return;

  if (isCompletedToday(habit)) {
    habit.completedDates = habit.completedDates.filter(
      date => date !== today
    );
  } else {
    habit.completedDates.push(today);
  }

  saveHabits();
  renderAll();

  const updatedButton = document.querySelector(
    `[data-complete-id="${id}"]`
  );

  if (updatedButton) {
    updatedButton.classList.add("complete-pop");
  }
}

// Delete habit
function deleteHabit(id) {
  const shouldDelete = confirm("Are you sure you want to delete this habit?");

  if (!shouldDelete) return;

  habits = habits.filter(habit => habit.id !== id);

  saveHabits();
  renderAll();
}

// Render habit cards
function renderHabits() {
  habitGrid.innerHTML = "";

  let filteredHabits = habits;

  if (currentFilter === "done") {
    filteredHabits = habits.filter(isCompletedToday);
  }

  if (currentFilter === "pending") {
    filteredHabits = habits.filter(
      habit => !isCompletedToday(habit)
    );
  }

  if (filteredHabits.length === 0) {
    const message = habits.length === 0
      ? "Start building better habits today."
      : "No habits found in this category.";

    habitGrid.innerHTML = `
      <div class="empty-state">
        <h3>No habits here yet 🌱</h3>
        <p>${message}</p>
      </div>
    `;

    return;
  }

  filteredHabits.forEach(habit => {
    const completed = isCompletedToday(habit);
    const streak = calculateStreak(habit.completedDates);

    const habitCard = document.createElement("article");

    habitCard.className = `card habit ${completed ? "done" : ""}`;

    const emoji = document.createElement("div");
    emoji.className = "habit-emoji";
    emoji.textContent = habit.emoji;
    emoji.setAttribute("aria-hidden", "true");

    const name = document.createElement("h3");
    name.className = "habit-name";
    name.textContent = habit.name;

    const streakText = document.createElement("p");
    streakText.className = "habit-streak";
    streakText.textContent = `🔥 ${streak} day streak`;

    const actions = document.createElement("div");
    actions.className = "habit-actions";

    const completeButton = document.createElement("button");
    completeButton.type = "button";
    completeButton.className = `btn ${completed ? "completed" : ""}`;
    completeButton.textContent = completed ? "✓ Completed" : "Mark Done";
    completeButton.dataset.completeId = habit.id;

    completeButton.setAttribute(
      "aria-label",
      completed
        ? `Mark ${habit.name} as incomplete`
        : `Mark ${habit.name} as complete`
    );

    completeButton.addEventListener("click", () => {
      toggleHabit(habit.id, completeButton);
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "btn delete-btn";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute(
      "aria-label",
      `Delete ${habit.name}`
    );

    deleteButton.addEventListener("click", () => {
      deleteHabit(habit.id);
    });

    actions.append(completeButton, deleteButton);

    habitCard.append(
      emoji,
      name,
      streakText,
      actions
    );

    habitGrid.appendChild(habitCard);
  });
}

// Update progress statistics
function updateSummary() {
  const doneCount = habits.filter(isCompletedToday).length;

  document.getElementById("done-count").textContent =
    `${doneCount}/${habits.length}`;

  const bestStreak = habits.reduce((best, habit) => {
    return Math.max(
      best,
      calculateBestStreak(habit.completedDates)
    );
  }, 0);

  document.getElementById("best-streak").textContent =
    `${bestStreak} days`;

  const totalCompletions = habits.reduce((total, habit) => {
    return total + habit.completedDates.filter(date => {
      const difference =
        (new Date(today) - new Date(date)) / (1000 * 60 * 60 * 24);

      return difference >= 0 && difference < 7;
    }).length;
  }, 0);

  const possibleCompletions = habits.length * 7;

  const weeklyRate = possibleCompletions === 0
    ? 0
    : Math.round((totalCompletions / possibleCompletions) * 100);

  document.getElementById("weekly-rate").textContent =
    `${Math.min(weeklyRate, 100)}%`;
}

// Render weekly chart
function renderWeeklyChart() {
  const chart = document.getElementById("weekly-chart");

  chart.innerHTML = "";

  const days = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);

    const dateString = formatDate(date);

    const completed = habits.filter(habit =>
      habit.completedDates.includes(dateString)
    ).length;

    const percentage = habits.length === 0
      ? 0
      : Math.round((completed / habits.length) * 100);

    days.push({
      label: date.toLocaleDateString("en-US", {
        weekday: "short"
      }),
      percentage,
      isToday: i === 0
    });
  }

  days.forEach(day => {
    const dayElement = document.createElement("div");

    dayElement.className = `chart-day ${day.isToday ? "today" : ""}`;

    const percentage = document.createElement("span");
    percentage.className = "bar-percentage";
    percentage.textContent = `${day.percentage}%`;

    const barArea = document.createElement("div");
    barArea.className = "bar-area";

    const bar = document.createElement("div");
    bar.className = "bar";

    bar.setAttribute(
      "aria-label",
      `${day.label}: ${day.percentage}% completed`
    );

    barArea.appendChild(bar);

    const label = document.createElement("span");
    label.className = "day-label";
    label.textContent = day.label;

    dayElement.append(
      percentage,
      barArea,
      label
    );

    chart.appendChild(dayElement);

    requestAnimationFrame(() => {
      bar.style.height = `${day.percentage}%`;
    });
  });
}

// Filter habits
filterContainer.addEventListener("click", event => {
  const button = event.target.closest(".filter-btn");

  if (!button) return;

  currentFilter = button.dataset.filter;

  document.querySelectorAll(".filter-btn").forEach(filter => {
    const active = filter === button;

    filter.classList.toggle("active", active);
    filter.setAttribute("aria-pressed", String(active));
  });

  renderHabits();
});

// Theme toggle
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;

  const isDark = theme === "dark";

  themeIcon.textContent = isDark ? "☀" : "☾";

  themeToggle.setAttribute(
    "aria-label",
    isDark ? "Switch to light mode" : "Switch to dark mode"
  );

  localStorage.setItem(THEME_KEY, theme);
}

themeToggle.addEventListener("click", () => {
  const currentTheme = document.documentElement.dataset.theme;

  applyTheme(currentTheme === "dark" ? "light" : "dark");
});

// Daily quote
async function loadQuote() {
  const quoteText = document.getElementById("quote-text");
  const quoteAuthor = document.getElementById("quote-author");

  const fallbackQuotes = [
    {
      quote: "Small steps every day lead to big changes.",
      author: "Unknown"
    },
    {
      quote: "Success is the sum of small efforts repeated daily.",
      author: "Robert Collier"
    },
    {
      quote: "Great things are done by a series of small things brought together.",
      author: "Vincent van Gogh"
    }
  ];

  try {
    const response = await fetch("https://dummyjson.com/quotes/random");

    if (!response.ok) {
      throw new Error("Quote request failed");
    }

    const data = await response.json();

    quoteText.textContent = `"${data.quote}"`;
    quoteAuthor.textContent = `— ${data.author}`;
  } catch (error) {
    const quote = fallbackQuotes[
      new Date().getDate() % fallbackQuotes.length
    ];

    quoteText.textContent = `"${quote.quote}"`;
    quoteAuthor.textContent = `— ${quote.author}`;
  }
}

// Render everything
function renderAll() {
  renderHabits();
  updateSummary();
  renderWeeklyChart();
}

// Initialize application
function init() {
  displayDate();
  loadQuote();
  renderAll();
}

init();