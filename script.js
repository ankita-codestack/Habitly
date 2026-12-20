
// ============ Habit Data ============

let habits = [];
let selectedEmoji = "💧";
let activeFilter = "all";


// ============ Date Helpers ============

function getDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

const today = getDateString();

function getPreviousDate(dateString, days = 1) {
  const date = new Date(`${dateString}T12:00:00`);
  date.setDate(date.getDate() - days);

  return getDateString(date);
}


// ============ Load Saved Habits ============

function loadHabits() {
  try {
    const savedHabits = localStorage.getItem("habitly-habits");

    if (savedHabits) {
      const parsedHabits = JSON.parse(savedHabits);

      if (Array.isArray(parsedHabits)) {
        habits = parsedHabits.filter(habit =>
          habit &&
          typeof habit.id === "string" &&
          typeof habit.name === "string" &&
          typeof habit.emoji === "string" &&
          Array.isArray(habit.completedDates) &&
          habit.completedDates.every(date =>
            typeof date === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(date)
          )
        );
      }
    }
  } catch (error) {
    console.error("Unable to load habits:", error);
    habits = [];
  }
}


// ============ Save Habits ============

function saveHabits() {
  try {
    localStorage.setItem("habitly-habits", JSON.stringify(habits));
  } catch (error) {
    console.error("Unable to save habits:", error);

    document.getElementById("form-message").textContent =
      "Unable to save data. Please check your browser storage.";
  }
}


// ============ Calculate Streak ============

function calculateStreak(completedDates) {
  const completedSet = new Set(completedDates);

  let currentDate = completedSet.has(today)
    ? today
    : getPreviousDate(today);

  let streak = 0;

  while (completedSet.has(currentDate)) {
    streak++;

    currentDate = getPreviousDate(currentDate);
  }

  return streak;
}


// ============ Render Habits ============

function renderHabits() {
  const habitGrid = document.getElementById("habit-grid");

  habitGrid.innerHTML = "";

  let filteredHabits = habits;

  if (activeFilter === "done") {
    filteredHabits = habits.filter(habit =>
      habit.completedDates.includes(today)
    );
  } else if (activeFilter === "pending") {
    filteredHabits = habits.filter(habit =>
      !habit.completedDates.includes(today)
    );
  }

  if (habits.length === 0) {
    habitGrid.innerHTML = `
      <div class="empty-state">
        <h3>No habits yet 🌱</h3>
        <p>Start small! Add your first habit above.</p>
      </div>
    `;
  } else if (filteredHabits.length === 0) {
    habitGrid.innerHTML = `
      <div class="empty-state">
        <h3>No habits found</h3>
        <p>There are no habits in this filter right now.</p>
      </div>
    `;
  }

  filteredHabits.forEach(habit => {
    const isCompleted = habit.completedDates.includes(today);
    const streak = calculateStreak(habit.completedDates);

    const card = document.createElement("article");

    card.className = isCompleted
      ? "card habit done"
      : "card habit";

    const emoji = document.createElement("span");
    emoji.className = "habit-emoji";
    emoji.textContent = habit.emoji;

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
    completeButton.className = isCompleted
      ? "btn completed"
      : "btn";

    completeButton.textContent = isCompleted
      ? "✓ Completed"
      : "Complete";

    completeButton.addEventListener("click", () => {
      toggleComplete(habit.id);
    });

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "btn delete-btn";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", () => {
      deleteHabit(habit.id);
    });

    actions.append(completeButton, deleteButton);

    card.append(emoji, name, streakText, actions);

    habitGrid.appendChild(card);
  });

  updateSummary();
  renderWeeklyChart();
}


// ============ Add Habit ============

function addHabit(event) {
  event.preventDefault();

  const input = document.getElementById("habit-input");
  const message = document.getElementById("form-message");

  const habitName = input.value.trim();

  message.textContent = "";

  if (habitName === "") {
    message.textContent = "Please enter a habit name.";
    return;
  }

  const duplicate = habits.some(habit =>
    habit.name.toLowerCase() === habitName.toLowerCase()
  );

  if (duplicate) {
    message.textContent = "This habit already exists!";
    return;
  }

  const newHabit = {
    id: crypto.randomUUID(),
    name: habitName,
    emoji: selectedEmoji,
    completedDates: []
  };

  habits.push(newHabit);

  saveHabits();
  renderHabits();

  input.value = "";
  input.focus();
}


// ============ Complete Habit ============

function toggleComplete(id) {
  const habit = habits.find(habit => habit.id === id);

  if (!habit) return;

  const index = habit.completedDates.indexOf(today);

  if (index === -1) {
    habit.completedDates.push(today);
  } else {
    habit.completedDates.splice(index, 1);
  }

  saveHabits();
  renderHabits();
}


// ============ Delete Habit ============

function deleteHabit(id) {
  const confirmed = confirm(
    "Are you sure you want to delete this habit?"
  );

  if (!confirmed) return;

  habits = habits.filter(habit => habit.id !== id);

  saveHabits();
  renderHabits();
}


// ============ Update Summary ============

function updateSummary() {
  const completedCount = habits.filter(habit =>
    habit.completedDates.includes(today)
  ).length;

  document.getElementById("done-count").textContent =
    `${completedCount}/${habits.length}`;

  const bestStreak = habits.length === 0
    ? 0
    : Math.max(
        ...habits.map(habit =>
          calculateStreak(habit.completedDates)
        )
      );

  document.getElementById("best-streak").textContent =
    `${bestStreak} days`;

  let totalCompletions = 0;

  for (let i = 0; i < 7; i++) {
    const date = getPreviousDate(today, i);

    habits.forEach(habit => {
      if (habit.completedDates.includes(date)) {
        totalCompletions++;
      }
    });
  }

  const possibleCompletions = habits.length * 7;

  const weeklyRate = possibleCompletions === 0
    ? 0
    : Math.round(
        (totalCompletions / possibleCompletions) * 100
      );

  document.getElementById("weekly-rate").textContent =
    `${weeklyRate}%`;
}


// ============ Weekly Chart ============

function renderWeeklyChart() {
  const chart = document.getElementById("weekly-chart");

  chart.innerHTML = "";

  for (let i = 6; i >= 0; i--) {
    const date = getPreviousDate(today, i);

    const completedCount = habits.filter(habit =>
      habit.completedDates.includes(date)
    ).length;

    const percentage = habits.length === 0
      ? 0
      : Math.round((completedCount / habits.length) * 100);

    const dateObject = new Date(`${date}T12:00:00`);

    const dayLabel = dateObject.toLocaleDateString("en-US", {
      weekday: "short"
    });

    const isToday = date === today;

    const dayColumn = document.createElement("div");
    dayColumn.className = isToday
      ? "chart-day today"
      : "chart-day";

    const percentageText = document.createElement("span");
    percentageText.className = "bar-percentage";
    percentageText.textContent = `${percentage}%`;

    const barArea = document.createElement("div");
    barArea.className = "bar-area";

    const bar = document.createElement("div");
    bar.className = "bar";
    bar.style.height = `${percentage}%`;

    const label = document.createElement("span");
    label.className = "day-label";
    label.textContent = dayLabel;

    barArea.appendChild(bar);

    dayColumn.append(
      percentageText,
      barArea,
      label
    );

    chart.appendChild(dayColumn);
  }
}


// ============ Habit Filters ============

document.getElementById("habit-filters").addEventListener("click", event => {
  const button = event.target.closest(".filter-btn");

  if (!button) return;

  activeFilter = button.dataset.filter;

  document.querySelectorAll(".filter-btn").forEach(filterButton => {
    filterButton.classList.remove("active");
  });

  button.classList.add("active");

  renderHabits();
});


// ============ Emoji Picker ============

document.getElementById("emoji-picker").addEventListener("click", event => {
  const button = event.target.closest(".emoji-option");

  if (!button) return;

  selectedEmoji = button.dataset.emoji;

  document.querySelectorAll(".emoji-option").forEach(option => {
    option.classList.remove("selected");
  });

  button.classList.add("selected");
});


// ============ Form Event ============

document.getElementById("habit-form").addEventListener("submit", addHabit);


// ============ Today's Date ============

function displayDate() {
  const currentDate = new Date();

  document.getElementById("today").textContent =
    currentDate.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long"
    });
}


// ============ Daily Quote ============

async function fetchQuote() {
  const quoteText = document.getElementById("quote-text");
  const quoteAuthor = document.getElementById("quote-author");

  quoteText.textContent = "Loading...";
  quoteAuthor.textContent = "";

  const fallbackQuotes = [
    {
      quote: "Great things are done by a series of small things brought together.",
      author: "Vincent van Gogh"
    },
    {
      quote: "It always seems impossible until it's done.",
      author: "Nelson Mandela"
    },
    {
      quote: "Success is the sum of small efforts repeated day in and day out.",
      author: "Robert Collier"
    }
  ];

  try {
    const response = await fetch(
      "https://dummyjson.com/quotes/random"
    );

    if (!response.ok) {
      throw new Error("Unable to fetch quote");
    }

    const data = await response.json();

    if (!data.quote || !data.author) {
      throw new Error("Invalid quote response");
    }

    quoteText.textContent = `"${data.quote}"`;
    quoteAuthor.textContent = `— ${data.author}`;

  } catch (error) {
    console.error("Quote API error:", error);

    const randomIndex = Math.floor(
      Math.random() * fallbackQuotes.length
    );

    const quote = fallbackQuotes[randomIndex];

    quoteText.textContent = `"${quote.quote}"`;
    quoteAuthor.textContent = `— ${quote.author}`;
  }
}


// ============ Initialize App ============

loadHabits();
displayDate();
renderHabits();
fetchQuote();
