
/* ==========================================
   DailyBuddy - Complete JavaScript
   Calendar + Tasks + Dynamic Categories
========================================== */

const $ = id => document.getElementById(id);

// DOM
const calendar = $("calendar");
const monthTitle = $("month-title");
const selectedDateTitle = $("selected-date");
const taskList = $("task-list");
const taskProgress = $("task-progress");

const taskModal = $("task-modal");
const taskForm = $("task-form");

const categoryModal = $("category-modal");
const categoryForm = $("category-form");

// Default categories
const defaultCategories = [
    { id: "study", name: "課業／課程", color: "#FFF1A8" },
    { id: "work", name: "打工", color: "#F6D5DC" },
    { id: "personal", name: "個人及社團", color: "#DCE8FF" },
    { id: "special", name: "特殊活動／多日行程", color: "#E8D5F5" }
];

// Safe data loading
function loadData(key, fallback) {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : fallback;
    } catch (error) {
        console.error("Data loading error:", error);
        return fallback;
    }
}

let categories = loadData(
    "dailybuddy-categories",
    null
) || defaultCategories.map(item => ({ ...item }));

let tasks = loadData("dailybuddy-tasks", []);

// Calendar state
const today = new Date();

let currentYear = today.getFullYear();
let currentMonth = today.getMonth();
let selectedDate = formatDate(today);

let editingTaskId = null;
let editingCategoryId = null;


// ==========================================
// DATE HELPERS
// ==========================================

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function parseDate(value) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
}

function formatDisplayDate(value) {
    return parseDate(value).toLocaleDateString("zh-TW", {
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

function saveCategories() {
    localStorage.setItem(
        "dailybuddy-categories",
        JSON.stringify(categories)
    );
}

function getCategory(id) {
    return categories.find(category => category.id === id);
}


// ==========================================
// INITIAL DATA MIGRATION
// ==========================================

// Older tasks did not save their own colors.
// Save their current category color once.
let tasksChanged = false;

tasks.forEach(task => {

    if (!task.endDate) {
        task.endDate = task.date;
        tasksChanged = true;
    }

    if (!task.status) {
        task.status = "pending";
        tasksChanged = true;
    }

    if (!task.color) {
        const category = getCategory(task.category);

        task.color = category
            ? category.color
            : "#E8D5F5";

        task.categoryName = category
            ? category.name
            : "舊分類";

        tasksChanged = true;
    }

    if (!task.categoryName) {
        const category = getCategory(task.category);

        task.categoryName = category
            ? category.name
            : "舊分類";

        tasksChanged = true;
    }
});

if (tasksChanged) {
    saveTasks();
}

saveCategories();


// ==========================================
// CATEGORY MANAGEMENT
// ==========================================

function renderCategories() {

    const categoryList = $("category-list");
    const categorySelect = $("task-category");

    categoryList.innerHTML = "";
    categorySelect.innerHTML = "";

    categories.forEach(category => {

        // Sidebar category
        const item = document.createElement("div");
        item.className = "category-item";

        const dot = document.createElement("span");
        dot.className = "category-dot";
        dot.style.backgroundColor = category.color;

        const name = document.createElement("span");
        name.textContent = category.name;

        item.append(dot, name);
        categoryList.appendChild(item);

        // Task form option
        const option = document.createElement("option");
        option.value = category.id;
        option.textContent = category.name;

        categorySelect.appendChild(option);
    });

    renderCategorySettings();
}


function renderCategorySettings() {

    const container = $("category-list-settings");
    container.innerHTML = "";

    if (categories.length === 0) {
        const message = document.createElement("p");
        message.className = "category-description";
        message.textContent = "No categories yet. Add one below!";
        container.appendChild(message);
        return;
    }

    categories.forEach(category => {

        const row = document.createElement("div");
        row.className = "category-setting-item";

        const dot = document.createElement("span");
        dot.className = "category-dot";
        dot.style.backgroundColor = category.color;

        const name = document.createElement("span");
        name.className = "category-name";
        name.textContent = category.name;

        // Edit button
        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "✎";
        editButton.title = "Edit category";

        editButton.addEventListener("click", () => {

            editingCategoryId = category.id;

            $("category-name").value = category.name;
            $("category-color").value = category.color;

            $("category-form-title").textContent =
                "Edit Category";
        });

        // Delete button
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "🗑";
        deleteButton.title = "Delete category";

        deleteButton.addEventListener("click", () => {

            const confirmed = confirm(
                `確定刪除「${category.name}」分類嗎？\n\n` +
                "已建立的行程會保留原本顏色及名稱。"
            );

            if (!confirmed) return;

            categories = categories.filter(
                item => item.id !== category.id
            );

            // Keep historical task information.
            tasks.forEach(task => {
                if (task.category === category.id) {
                    task.category = null;
                }
            });

            saveCategories();
            saveTasks();

            renderAll();
        });

        row.append(dot, name, editButton, deleteButton);
        container.appendChild(row);
    });
}


// Open category modal
function openCategoryModal() {

    editingCategoryId = null;
    categoryForm.reset();

    $("category-color").value = "#E8D5F5";
    $("category-form-title").textContent = "Add New Category";

    renderCategorySettings();

    categoryModal.classList.remove("hidden");
}

$("manage-categories-btn").addEventListener(
    "click",
    openCategoryModal
);

$("close-category-modal").addEventListener("click", () => {
    categoryModal.classList.add("hidden");
});

categoryModal.addEventListener("click", event => {
    if (event.target === categoryModal) {
        categoryModal.classList.add("hidden");
    }
});


// Save category
categoryForm.addEventListener("submit", event => {

    event.preventDefault();

    const name = $("category-name").value.trim();
    const color = $("category-color").value;

    if (!name) {
        alert("Please enter a category name.");
        return;
    }

    if (editingCategoryId) {

        const category = getCategory(editingCategoryId);

        if (!category) return;

        // Change category settings only.
        // Historical tasks keep their original colors.
        category.name = name;
        category.color = color;

    } else {

        const newCategory = {
            id: "category-" + Date.now(),
            name,
            color
        };

        categories.push(newCategory);
    }

    saveCategories();

    editingCategoryId = null;
    categoryForm.reset();

    $("category-color").value = "#E8D5F5";
    $("category-form-title").textContent = "Add New Category";

    renderAll();
});


// ==========================================
// CALENDAR
// ==========================================

function renderCalendar() {

    calendar.innerHTML = "";

    monthTitle.textContent =
        `${currentYear}年 ${currentMonth + 1}月`;

    const weekdays = [
        "SUN", "MON", "TUE", "WED",
        "THU", "FRI", "SAT"
    ];

    weekdays.forEach(day => {

        const element = document.createElement("div");
        element.className = "weekday";
        element.textContent = day;

        calendar.appendChild(element);
    });

    const firstDay = new Date(
        currentYear, currentMonth, 1
    ).getDay();

    const daysInMonth = new Date(
        currentYear, currentMonth + 1, 0
    ).getDate();

    const totalCells = Math.ceil(
        (firstDay + daysInMonth) / 7
    ) * 7;

    for (let i = 0; i < totalCells; i++) {

        const dayNumber = i - firstDay + 1;

        const cell = document.createElement("div");
        cell.className = "calendar-day";

        if (dayNumber < 1 || dayNumber > daysInMonth) {
            calendar.appendChild(cell);
            continue;
        }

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

        // Show all tasks covering this date
        const dailyTasks = tasks.filter(task =>
            date >= task.date && date <= task.endDate
        );

        dailyTasks.forEach(task => {

            const event = document.createElement("div");
            event.className = "calendar-event";

            event.style.setProperty(
                "--event-color",
                task.color || "#E8D5F5"
            );

            event.textContent =
                (task.status === "completed" ? "✓ " : "") +
                task.title;

            if (task.status === "completed") {
                event.classList.add("completed");
            }

            event.title = task.title;

            cell.appendChild(event);
        });

        cell.addEventListener("click", () => {

            selectedDate = date;

            renderCalendar();
            renderDailyTasks();
        });

        calendar.appendChild(cell);
    }
}


// ==========================================
// DAILY TASKS
// ==========================================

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

        const icon = document.createElement("span");
        icon.textContent = "🌼";

        const message = document.createElement("p");
        message.textContent =
            "No tasks yet. Enjoy your free time!";

        empty.append(icon, message);
        taskList.appendChild(empty);

        return;
    }

    dailyTasks.forEach(task => {

        const card = document.createElement("div");
        card.className = "task-card";

        card.style.setProperty(
            "--task-color",
            task.color || "#E8D5F5"
        );

        const info = document.createElement("div");
        info.className = "task-info";

        const title = document.createElement("h3");
        title.textContent = task.title;

        if (task.status === "completed") {
            title.classList.add("task-completed");
        }

        const time = document.createElement("p");

        time.textContent = task.startTime
            ? `${task.startTime}${task.endTime ? " - " + task.endTime : ""}`
            : "No specific time";

        const categoryText = document.createElement("p");
        categoryText.textContent =
            task.categoryName || "舊分類";

        info.append(title, time, categoryText);

        if (task.date !== task.endDate) {

            const range = document.createElement("p");
            range.textContent =
                `${task.date} 至 ${task.endDate}`;

            info.appendChild(range);
        }

        if (task.notes) {

            const notes = document.createElement("p");
            notes.textContent = task.notes;

            info.appendChild(notes);
        }

        const actions = document.createElement("div");
        actions.className = "task-actions";

        // Status button
        const statusButton = document.createElement("button");

        statusButton.textContent =
            task.status === "completed" ? "✓" :
            task.status === "unfinished" ? "✕" : "○";

        statusButton.title = "Change task status";

        statusButton.addEventListener("click", () => {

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

        // Edit button
        const editButton = document.createElement("button");
        editButton.textContent = "✎";
        editButton.title = "Edit task";

        editButton.addEventListener("click", () => {
            openEditModal(task);
        });

        // Delete button
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "🗑";
        deleteButton.title = "Delete task";

        deleteButton.addEventListener("click", () => {

            if (confirm("確定刪除這項行程嗎？")) {

                tasks = tasks.filter(
                    item => item.id !== task.id
                );

                saveTasks();
                renderAll();
            }
        });

        actions.append(
            statusButton,
            editButton,
            deleteButton
        );

        card.append(info, actions);
        taskList.appendChild(card);
    });
}


// ==========================================
// ADD / EDIT TASK
// ==========================================

function openAddModal() {

    editingTaskId = null;

    taskForm.reset();

    $("task-date").value = selectedDate;
    $("task-end-date").value = selectedDate;

    const categorySelect = $("task-category");

    categorySelect.disabled = categories.length === 0;

    $("task-modal")
        .querySelector(".modal-header h2")
        .textContent = "Add New Task";

    taskModal.classList.remove("hidden");
}


function openEditModal(task) {

    editingTaskId = task.id;

    $("task-title").value = task.title;
    $("task-date").value = task.date;
    $("task-end-date").value = task.endDate;
    $("task-start").value = task.startTime || "";
    $("task-end").value = task.endTime || "";
    $("task-notes").value = task.notes || "";

    const categorySelect = $("task-category");

    categorySelect.disabled = categories.length === 0;

    // Preserve old category if it has been deleted.
    const existingOption = Array.from(
        categorySelect.options
    ).some(option => option.value === task.category);

    if (existingOption) {
        categorySelect.value = task.category;
    } else {
        categorySelect.value = "";
    }

    $("task-modal")
        .querySelector(".modal-header h2")
        .textContent = "Edit Task";

    taskModal.classList.remove("hidden");
}


function closeTaskModal() {
    taskModal.classList.add("hidden");
}


// Submit task form
taskForm.addEventListener("submit", event => {

    event.preventDefault();

    const title = $("task-title").value.trim();
    const date = $("task-date").value;
    const endDate = $("task-end-date").value;

    const startTime = $("task-start").value;
    const endTime = $("task-end").value;

    const categoryId = $("task-category").value;
    const notes = $("task-notes").value.trim();

    if (!title || !date || !endDate) {
        alert("請填寫事項名稱及日期！");
        return;
    }

    if (endDate < date) {
        alert("結束日期不能早於開始日期！");
        return;
    }

    if (
        startTime &&
        endTime &&
        date === endDate &&
        endTime < startTime
    ) {
        alert("結束時間不能早於開始時間！");
        return;
    }

    const selectedCategory = getCategory(categoryId);

    if (categories.length === 0 && !editingTaskId) {
        alert("請先建立至少一個分類！");
        return;
    }

    if (!editingTaskId && !selectedCategory) {
        alert("請選擇一個有效分類！");
        return;
    }

    if (editingTaskId) {

        const task = tasks.find(
            item => item.id === editingTaskId
        );

        if (!task) return;

        task.title = title;
        task.date = date;
        task.endDate = endDate;
        task.startTime = startTime;
        task.endTime = endTime;
        task.notes = notes;

        // Only change color when user selects a valid new category.
        // If the old category was deleted, retain its original color.
        if (selectedCategory) {

            task.category = selectedCategory.id;
            task.categoryName = selectedCategory.name;
            task.color = selectedCategory.color;
        }

    } else {

        tasks.push({

            id: Date.now().toString(),

            title,
            date,
            endDate,

            startTime,
            endTime,

            category: selectedCategory.id,
            categoryName: selectedCategory.name,
            color: selectedCategory.color,

            notes,

            status: "pending"
        });
    }

    saveTasks();

    selectedDate = date;

    const selected = parseDate(date);

    currentYear = selected.getFullYear();
    currentMonth = selected.getMonth();

    closeTaskModal();

    renderAll();
});


// ==========================================
// NAVIGATION
// ==========================================

$("prev-month").addEventListener("click", () => {

    currentMonth--;

    if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
    }

    renderCalendar();
});


$("next-month").addEventListener("click", () => {

    currentMonth++;

    if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
    }

    renderCalendar();
});


$("today-btn").addEventListener("click", () => {

    const now = new Date();

    currentYear = now.getFullYear();
    currentMonth = now.getMonth();

    selectedDate = formatDate(now);

    renderAll();
});


// ==========================================
// MODAL EVENTS
// ==========================================

$("add-task-btn").addEventListener(
    "click",
    openAddModal
);

$("close-modal").addEventListener(
    "click",
    closeTaskModal
);

taskModal.addEventListener("click", event => {

    if (event.target === taskModal) {
        closeTaskModal();
    }
});


// ==========================================
// INITIAL RENDER
// ==========================================

function renderAll() {

    renderCategories();
    renderCalendar();
    renderDailyTasks();
}

renderAll();

// ==========================================
// DAILYBUDDY AI - GROQ INTEGRATION
// ==========================================

const analyzeBtn = $("analyze-btn");
const aiSuggestion = $("ai-suggestion");

analyzeBtn.addEventListener("click", async () => {
    if (!tasks || tasks.length === 0) {
        aiSuggestion.innerHTML = "<p>目前還沒有行程，先新增一些任務吧！</p>";
        return;
    }

    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "AI is thinking... ✨";
    aiSuggestion.innerHTML = "<p>DailyBuddy正在分析你的行程，請稍候...</p>";

    try {
        const response = await fetch(
            "https://dailybuddy-ai.113305024.workers.dev/analyze",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    tasks: tasks
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.error || "AI analysis failed.");
        }

function formatAIText(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/^### (.*)$/gm, "<h4>$1</h4>")
    .replace(/^## (.*)$/gm, "<h3>$1</h3>")
    .replace(/\n/g, "<br>");
}

aiSuggestion.innerHTML = `
  <div class="ai-result">
    <h3>✨ Your DailyBuddy Analysis</h3>
    <div class="ai-result-content">
      ${formatAIText(data.analysis)}
    </div>
  </div>
`;

    } catch (error) {
        console.error("DailyBuddy AI Error:", error);

        aiSuggestion.innerHTML = `
            <p>抱歉，AI暫時無法分析你的行程。</p>
            <p>${error.message}</p>
        `;

    } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.textContent = "Analyze My Schedule ✨";
    }
});

