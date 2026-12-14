
/* =====================================
   DailyBuddy - Calendar & Task Manager
===================================== */

// DOM Elements
const calendar = document.getElementById("calendar");
const monthTitle = document.getElementById("month-title");
const selectedDateTitle = document.getElementById("selected-date");
const taskList = document.getElementById("task-list");
const taskProgress = document.getElementById("task-progress");

const modal = document.getElementById("task-modal");
const taskForm = document.getElementById("task-form");

const todayBtn = document.getElementById("today-btn");
const addTaskBtn = document.getElementById("add-task-btn");
const closeModalBtn = document.getElementById("close-modal");

const prevMonthBtn = document.getElementById("prev-month");
const nextMonthBtn = document.getElementById("next-month");

// Date Settings
const today = new Date();

let currentYear = today.getFullYear();
let currentMonth = today.getMonth();

let selectedDate = formatDate(today);

// Category Colors
const categories = {
    study: "課業／課程",
    work: "打工",
    personal: "個人及社團",
    special: "特殊活動"
};

// Load Tasks
let tasks = JSON.parse(
    localStorage.getItem("dailybuddy-tasks") || "[]"
);

// Create edit ID field
let editingTaskId = null;


// =====================================
// Date Helpers
// =====================================

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function parseDate(dateString) {
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day);
}

function formatDisplayDate(dateString) {
    const date = parseDate(dateString);

    return date.toLocaleDateString("zh-TW", {
        year: "numeric",
        month: "long",
        day: "numeric",
        weekday: "long"
    });
}

function saveTasks() {
    localStorage.setItem(
        "dailybuddy-tasks",
        JSON.stringify(tasks)
    );
}


// =====================================
// Calendar
// =====================================

function renderCalendar() {

    calendar.innerHTML = "";

    monthTitle.textContent =
        `${currentYear}年 ${currentMonth + 1}月`;

    const weekdays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

    weekdays.forEach(day => {
        const weekday = document.createElement("div");
        weekday.className = "weekday";
        weekday.textContent = day;
        calendar.appendChild(weekday);
    });

    const firstDay = new Date(currentYear, currentMonth, 1).getDay();

    const daysInMonth =
        new Date(currentYear, currentMonth + 1, 0).getDate();

    const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

    for (let i = 0; i < totalCells; i++) {

        const dayNumber = i - firstDay + 1;

        const cell = document.createElement("div");
        cell.className = "calendar-day";

        if (dayNumber > 0 && dayNumber <= daysInMonth) {

            const date = formatDate(
                new Date(currentYear, currentMonth, dayNumber)
            );

            cell.dataset.date = date;

            const number = document.createElement("span");
            number.className = "day-number";
            number.textContent = dayNumber;

            if (date === formatDate(new Date())) {
                cell.classList.add("today");
            }

            if (date === selectedDate) {
                cell.classList.add("selected");
            }

            cell.appendChild(number);

            // Display tasks including multi-day events
            const dailyTasks = tasks.filter(task =>
                date >= task.date && date <= task.endDate
            );

            dailyTasks.forEach(task => {

                const event = document.createElement("div");

                event.className =
                    `calendar-event ${task.category}`;

                if (task.status === "completed") {
                    event.classList.add("completed");
                }

                event.textContent =
                    `${task.status === "completed" ? "✓ " : ""}${task.title}`;

                event.title = task.title;

                cell.appendChild(event);
            });

            cell.addEventListener("click", () => {
                selectedDate = date;
                renderCalendar();
                renderDailyTasks();
            });
        }

        calendar.appendChild(cell);
    }
}


// =====================================
// Daily Task List
// =====================================

function renderDailyTasks() {

    taskList.innerHTML = "";

    selectedDateTitle.textContent =
        formatDisplayDate(selectedDate);

    const dailyTasks = tasks
        .filter(task =>
            selectedDate >= task.date &&
            selectedDate <= task.endDate
        )
        .sort((a, b) =>
            (a.startTime || "99:99").localeCompare(
                b.startTime || "99:99"
            )
        );

    const completedCount = dailyTasks.filter(
        task => task.status === "completed"
    ).length;

    taskProgress.textContent =
        `${completedCount} / ${dailyTasks.length} completed`;

    if (dailyTasks.length === 0) {

        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.innerHTML = "<span>🌼</span><p>No tasks yet. Enjoy your free time!</p>";

        taskList.appendChild(empty);
        return;
    }

    dailyTasks.forEach(task => {

        const card = document.createElement("div");
        card.className = `task-card ${task.category}`;

        const info = document.createElement("div");
        info.className = "task-info";

        const title = document.createElement("h3");
        title.textContent = task.title;

        if (task.status === "completed") {
            title.classList.add("task-completed");
        }

        const time = document.createElement("p");

        const timeText = task.startTime
            ? `${task.startTime}${task.endTime ? " - " + task.endTime : ""}`
            : "No specific time";

        const durationText = task.date !== task.endDate
            ? ` · ${task.date} 至 ${task.endDate}`
            : "";

        time.textContent = timeText + durationText;

        info.appendChild(title);
        info.appendChild(time);

        if (task.notes) {
            const notes = document.createElement("p");
            notes.textContent = task.notes;
            info.appendChild(notes);
        }

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const statusBtn = document.createElement("button");

        statusBtn.textContent =
            task.status === "completed" ? "✓" :
            task.status === "unfinished" ? "✕" : "○";

        statusBtn.title = "切換完成狀態";

        statusBtn.addEventListener("click", () => {

            if (task.status === "pending") {
                task.status = "completed";
            } else if (task.status === "completed") {
                task.status = "unfinished";
            } else {
                task.status = "pending";
            }

            saveTasks();
            renderAll();
        });

        const editBtn = document.createElement("button");
        editBtn.textContent = "✎";
        editBtn.title = "編輯";

        editBtn.addEventListener("click", () => {
            openEditModal(task);
        });

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "🗑";
        deleteBtn.title = "刪除";

        deleteBtn.addEventListener("click", () => {

            if (confirm("確定要刪除這項行程嗎？")) {
                tasks = tasks.filter(item => item.id !== task.id);
                saveTasks();
                renderAll();
            }
        });

        actions.append(statusBtn, editBtn, deleteBtn);

        card.append(info, actions);
        taskList.appendChild(card);
    });
}


// =====================================
// Add / Edit Task
// =====================================

function openAddModal() {

    editingTaskId = null;

    taskForm.reset();

    document.getElementById("task-date").value =
        selectedDate;

    document.getElementById("task-end-date").value =
        selectedDate;

    document.querySelector(".modal-header h2").textContent =
        "Add New Task";

    modal.classList.remove("hidden");
}

function openEditModal(task) {

    editingTaskId = task.id;

    document.getElementById("task-title").value = task.title;
    document.getElementById("task-date").value = task.date;
    document.getElementById("task-end-date").value = task.endDate;
    document.getElementById("task-start").value = task.startTime || "";
    document.getElementById("task-end").value = task.endTime || "";
    document.getElementById("task-category").value = task.category;
    document.getElementById("task-notes").value = task.notes || "";

    document.querySelector(".modal-header h2").textContent =
        "Edit Task";

    modal.classList.remove("hidden");
}

function closeModal() {
    modal.classList.add("hidden");
}

taskForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const title = document.getElementById("task-title").value.trim();
    const date = document.getElementById("task-date").value;
    const endDate = document.getElementById("task-end-date").value;
    const startTime = document.getElementById("task-start").value;
    const endTime = document.getElementById("task-end").value;
    const category = document.getElementById("task-category").value;
    const notes = document.getElementById("task-notes").value.trim();

    if (!title || !date || !endDate) {
        alert("請填寫事項名稱及日期！");
        return;
    }

    if (endDate < date) {
        alert("結束日期不能早於開始日期！");
        return;
    }

    if (startTime && endTime && endDate === date && endTime < startTime) {
        alert("結束時間不能早於開始時間！");
        return;
    }

    if (editingTaskId) {

        const task = tasks.find(item => item.id === editingTaskId);

        Object.assign(task, {
            title,
            date,
            endDate,
            startTime,
            endTime,
            category,
            notes
        });

    } else {

        tasks.push({
            id: Date.now().toString(),
            title,
            date,
            endDate,
            startTime,
            endTime,
            category,
            notes,
            status: "pending"
        });
    }

    saveTasks();

    selectedDate = date;
    currentYear = parseDate(date).getFullYear();
    currentMonth = parseDate(date).getMonth();

    closeModal();
    renderAll();
});


// =====================================
// Navigation
// =====================================

prevMonthBtn.addEventListener("click", () => {

    currentMonth--;

    if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
    }

    renderCalendar();
});

nextMonthBtn.addEventListener("click", () => {

    currentMonth++;

    if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
    }

    renderCalendar();
});

todayBtn.addEventListener("click", () => {

    const now = new Date();

    currentYear = now.getFullYear();
    currentMonth = now.getMonth();
    selectedDate = formatDate(now);

    renderAll();
});

addTaskBtn.addEventListener("click", openAddModal);

closeModalBtn.addEventListener("click", closeModal);

modal.addEventListener("click", event => {
    if (event.target === modal) {
        closeModal();
    }
});


// =====================================
// Render All
// =====================================

function renderAll() {
    renderCalendar();
    renderDailyTasks();
}

// Initial Render
renderAll();
