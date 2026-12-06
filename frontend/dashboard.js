import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";


document.addEventListener("DOMContentLoaded", async function () {

    // ========================================
    // FIREBASE AUTHENTICATION
    // ========================================

    const currentUser = await new Promise((resolve) => {
        let unsubscribe = () => {};
        unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
            unsubscribe();
            resolve(firebaseUser);
        });
    });

    if (!currentUser) {
        window.location.href = "index.html";
        return;
    }

    const user = {
        uid: currentUser.uid,
        name: currentUser.displayName || currentUser.email?.split("@")[0] || "User",
        email: currentUser.email || ""
    };
    const uid = currentUser.uid;
    const userName = user.name;

    // ========================================
    // USER DETAILS
    // ========================================

    const sidebarUserName = document.getElementById("sidebarUserName");
    const welcomeHeading = document.getElementById("welcomeHeading");
    const userAvatar = document.getElementById("userAvatar");
    const topAvatar = document.getElementById("topAvatar");
    const settingsName = document.getElementById("settingsName");
    const settingsEmail = document.getElementById("settingsEmail");
    const settingsAvatar = document.getElementById("settingsAvatar");

    if (sidebarUserName) sidebarUserName.textContent = userName;

    if (welcomeHeading) {
        welcomeHeading.textContent = `Welcome back, ${userName}!`;
    }

    if (userAvatar) {
        userAvatar.textContent = userName.charAt(0).toUpperCase();
    }

    if (topAvatar) {
        topAvatar.textContent = userName.charAt(0).toUpperCase();
    }

    if (settingsName) settingsName.textContent = userName;

    if (settingsEmail) {
        settingsEmail.textContent = user.email || "";
    }

    if (settingsAvatar) {
        settingsAvatar.textContent = userName.charAt(0).toUpperCase();
    }

    const currentDateElement = document.getElementById("currentDate");

    if (currentDateElement) {
        currentDateElement.textContent =
            new Date().toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric"
            }).toUpperCase();
    }


    // ========================================
    // LIGHT / DARK THEME
    // ========================================

    const themeToggle = document.getElementById("themeToggle");
    const themeIcon = document.getElementById("themeIcon");

    function applyTheme(theme) {
        const isDark = theme === "dark";

        document.body.classList.toggle("dark-theme", isDark);

        if (themeIcon) {
            themeIcon.textContent = isDark ? "☀" : "☾";
        }

        if (themeToggle) {
            themeToggle.setAttribute(
                "aria-label",
                isDark ? "Switch to light mode" : "Switch to dark mode"
            );

            themeToggle.title = isDark
                ? "Switch to light mode"
                : "Switch to dark mode";
        }

        const settingsThemeToggle =
            document.getElementById("settingsThemeToggle");

        if (settingsThemeToggle) {
            settingsThemeToggle.checked = isDark;
        }
    }

    const savedTheme = localStorage.getItem("dofinityTheme") || "light";

    applyTheme(savedTheme);

    if (themeToggle) {
        themeToggle.addEventListener("click", () => {
            const nextTheme =
                document.body.classList.contains("dark-theme")
                    ? "light"
                    : "dark";

            localStorage.setItem("dofinityTheme", nextTheme);
            applyTheme(nextTheme);
        });
    }

    const settingsThemeToggle =
        document.getElementById("settingsThemeToggle");

    if (settingsThemeToggle) {
        settingsThemeToggle.addEventListener("change", () => {
            const nextTheme =
                settingsThemeToggle.checked ? "dark" : "light";

            localStorage.setItem("dofinityTheme", nextTheme);
            applyTheme(nextTheme);
        });
    }


    // ========================================
    // FIRESTORE DATA OPERATIONS
    // ========================================

    const userCollection = (name) => collection(db, "users", uid, name);
    const userDocument = (name, id) => doc(db, "users", uid, name, id);

    async function apiRequest(endpoint, options = {}) {
        const method = (options.method || "GET").toUpperCase();
        const parts = endpoint.split("/").filter(Boolean);
        const resource = parts[0];
        const itemId = parts[1];
        const payload = options.body ? JSON.parse(options.body) : {};

        if (resource === "tasks") {
            if (method === "GET") {
                const snapshot = await getDocs(userCollection("tasks"));
                return snapshot.docs.map((item) => ({ _id: item.id, ...item.data() }));
            }
            if (method === "POST") {
                const created = await addDoc(userCollection("tasks"), {
                    ...payload,
                    status: "todo",
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp()
                });
                return { _id: created.id, ...payload, status: "todo" };
            }
            if (method === "PUT" && itemId) {
                await updateDoc(userDocument("tasks", itemId), {
                    ...payload,
                    updatedAt: serverTimestamp()
                });
                return { _id: itemId, ...payload };
            }
            if (method === "DELETE" && itemId) {
                await deleteDoc(userDocument("tasks", itemId));
                return { success: true };
            }
        }

        if (resource === "events") {
            if (method === "GET") {
                const snapshot = await getDocs(userCollection("events"));
                return snapshot.docs.map((item) => ({ _id: item.id, ...item.data() }));
            }
            if (method === "POST") {
                const created = await addDoc(userCollection("events"), {
                    ...payload,
                    createdAt: serverTimestamp()
                });
                return { _id: created.id, ...payload };
            }
            if (method === "DELETE" && itemId) {
                await deleteDoc(userDocument("events", itemId));
                return { success: true };
            }
        }

        if (resource === "streaks" && method === "GET") {
            return calculateStreaks();
        }

        throw new Error(`Unsupported Firebase operation: ${method} ${endpoint}`);
    }

    function calculateStreaks() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayKey = getDateKey(today);

        // A day is successful only when EVERY task due that day is done.
        // Future-dated tasks never increase today's streak, even if completed early.
        const tasksByDate = new Map();
        tasks.filter(task => task.dueDate).forEach(task => {
            const key = databaseDateKey(task.dueDate);
            if (!key) return;
            if (!tasksByDate.has(key)) tasksByDate.set(key, []);
            tasksByDate.get(key).push(task);
        });

        const successfulDays = [];
        const activeDates = [];
        for (const [key, dayTasks] of tasksByDate.entries()) {
            const dateParts = key.split('-').map(Number);
            const dueDay = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
            dueDay.setHours(0, 0, 0, 0);

            if (dayTasks.every(task => task.status === 'done')) {
                if (dueDay <= today) successfulDays.push(key);
                else activeDates.push(key);
            } else {
                activeDates.push(key);
            }
        }

        successfulDays.sort();
        activeDates.sort();

        let bestStreak = 0;
        let run = 0;
        let previous = null;
        for (const key of successfulDays) {
            const [y, m, d] = key.split('-').map(Number);
            const date = new Date(y, m - 1, d);
            if (previous) {
                const diff = Math.round((date - previous) / 86400000);
                run = diff === 1 ? run + 1 : 1;
            } else {
                run = 1;
            }
            bestStreak = Math.max(bestStreak, run);
            previous = date;
        }

        const successfulSet = new Set(successfulDays);
        let currentStreak = 0;
        const cursor = new Date(today);
        // If today's tasks are not all complete, the current run can end yesterday.
        if (!successfulSet.has(todayKey)) cursor.setDate(cursor.getDate() - 1);
        while (successfulSet.has(getDateKey(cursor))) {
            currentStreak++;
            cursor.setDate(cursor.getDate() - 1);
        }

        const totalTracked = successfulDays.length + activeDates.length;
        const consistency = totalTracked
            ? Math.round(successfulDays.length / totalTracked * 100)
            : 0;
        return { currentStreak, bestStreak, consistency, successfulDays, activeDates };
    }

    // ========================================
    // CUSTOM NOTIFICATION
    // ========================================

    function notify(message, type = "success") {

        const oldToast = document.querySelector(".dofinity-toast");

        if (oldToast) oldToast.remove();

        const toast = document.createElement("div");

        toast.className =
            `dofinity-toast ${type === "error" ? "error" : ""}`;

        toast.textContent = message;

        document.body.appendChild(toast);

        setTimeout(() => toast.remove(), 3000);
    }


    // ========================================
    // TASK DATA
    // ========================================

    let tasks = [];


    // ========================================
    // DATE HELPERS
    // ========================================

    function getDateKey(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function databaseDateKey(value) {
        if (!value) return "";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "";

        // Handle date-only values without shifting their calendar day.
        if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return value;
        }

        return getDateKey(date);
    }

    function formatDateKey(dateKey, options = {
        day: "numeric",
        month: "long",
        year: "numeric"
    }) {
        const [year, month, day] = dateKey.split("-").map(Number);

        return new Date(year, month - 1, day)
            .toLocaleDateString("en-IN", options);
    }


    // ========================================
    // MY STREAKS
    // ========================================

    let streakData = {
        currentStreak: 0,
        bestStreak: 0,
        consistency: 0,
        successfulDays: [],
        activeDates: []
    };

    async function loadStreaks() {
        try {
            streakData = await apiRequest("/streaks");
            renderStreaks();
        } catch (error) {
            console.error("Streak loading error:", error);
            notify("Unable to load streak details.", "error");
        }
    }

    function renderStreaks() {

        const current = document.getElementById("currentStreak");
        const best = document.getElementById("bestStreak");
        const consistency = document.getElementById("streakConsistency");

        if (current) {
            current.textContent = streakData.currentStreak;
        }

        if (best) {
            best.textContent = streakData.bestStreak;
        }

        if (consistency) {
            consistency.textContent = `${streakData.consistency}%`;
        }

        const topStreak = document.querySelector(
            ".streak-indicator strong"
        );

        if (topStreak) {
            topStreak.textContent =
                `${streakData.currentStreak} Days`;
        }

        renderStreakCalendar();
    }

    function renderStreakCalendar() {

        const calendar = document.getElementById("streakCalendar");

        if (!calendar) return;

        calendar.innerHTML = "";

        const today = new Date();

        const year = today.getFullYear();
        const month = today.getMonth();

        const firstDay = new Date(year, month, 1);
        const totalDays = new Date(year, month + 1, 0).getDate();

        const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

        weekdays.forEach(day => {
            const heading = document.createElement("div");

            heading.className = "streak-calendar-day";
            heading.textContent = day;
            heading.style.fontWeight = "700";
            heading.style.minHeight = "35px";

            calendar.appendChild(heading);
        });

        for (let i = 0; i < firstDay.getDay(); i++) {
            const empty = document.createElement("div");
            calendar.appendChild(empty);
        }

        const todayKey = getDateKey(today);

        for (let day = 1; day <= totalDays; day++) {

            const date = new Date(year, month, day);
            const dateKey = getDateKey(date);

            const cell = document.createElement("div");

            cell.className = "streak-calendar-day";

            const number = document.createElement("strong");
            number.textContent = day;

            const status = document.createElement("small");

            if (streakData.successfulDays.includes(dateKey)) {
                cell.classList.add("successful");
                status.textContent = "Done";
            } else if (streakData.activeDates.includes(dateKey)) {
                cell.classList.add("incomplete");
                status.textContent = "Pending";
            } else {
                cell.classList.add("neutral");
                status.textContent = "—";
            }

            if (dateKey === todayKey) {
                cell.classList.add("today");
            }

            cell.append(number, status);
            calendar.appendChild(cell);
        }
    }


    // ========================================
    // TASK MODAL
    // ========================================

    function openTaskModal(task = null) {

        const isEditing = Boolean(task);

        const overlay = document.createElement("div");
        overlay.className = "task-modal-overlay";

        const modal = document.createElement("div");
        modal.className = "task-modal";

        const existingDate = task && task.dueDate
            ? databaseDateKey(task.dueDate)
            : "";

        modal.innerHTML = `
            <div class="modal-header">
                <div class="modal-heading">
                    <h2>${isEditing ? "Edit Your Task" : "Create New Task"}</h2>
                    <p>${isEditing
                        ? "Update your task details and stay organized."
                        : "Add a new goal to your productivity board."}</p>
                </div>

                <button type="button" class="modal-close"
                    aria-label="Close">×</button>
            </div>

            <form id="taskForm">
                <div class="task-form-group">
                    <label for="taskTitle">Task Title <span>*</span></label>
                    <input id="taskTitle" type="text"
                        placeholder="What do you want to accomplish?"
                        maxlength="100" required>
                </div>

                <div class="task-form-group">
                    <label for="taskDescription">Description</label>
                    <textarea id="taskDescription"
                        placeholder="Add some details about your task..."
                        maxlength="1000"></textarea>
                </div>

                <div class="task-form-group">
                    <label for="taskDifficulty">Difficulty Level</label>
                    <select id="taskDifficulty">
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                    </select>
                </div>

                <div class="task-form-group">
                    <label for="taskDueDate">Due Date</label>
                    <input id="taskDueDate" type="date">
                </div>

                <div class="modal-actions">
                    <button type="button" class="modal-cancel">Cancel</button>

                    <button type="submit" class="modal-save">
                        ${isEditing ? "Save Changes" : "Create Task"}
                    </button>
                </div>
            </form>
        `;

        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        const titleInput = modal.querySelector("#taskTitle");

        titleInput.value = task ? task.title : "";

        modal.querySelector("#taskDescription").value =
            task ? task.description || "" : "";

        modal.querySelector("#taskDifficulty").value =
            task ? task.difficulty : "Medium";

        modal.querySelector("#taskDueDate").value = existingDate;

        titleInput.focus();

        function closeModal() {
            overlay.remove();
        }

        modal.querySelector(".modal-close").addEventListener(
            "click", closeModal
        );

        modal.querySelector(".modal-cancel").addEventListener(
            "click", closeModal
        );

        overlay.addEventListener("click", event => {
            if (event.target === overlay) closeModal();
        });

        modal.querySelector("#taskForm").addEventListener(
            "submit",
            async function (event) {

                event.preventDefault();

                const title = titleInput.value.trim();

                const description =
                    modal.querySelector("#taskDescription").value.trim();

                const difficulty =
                    modal.querySelector("#taskDifficulty").value;

                const dueDate =
                    modal.querySelector("#taskDueDate").value;

                if (!title) {
                    notify("Please enter a task title.", "error");
                    titleInput.focus();
                    return;
                }

                const saveButton = modal.querySelector(".modal-save");

                saveButton.disabled = true;
                saveButton.textContent = "Saving...";

                try {

                    const payload = {
                        title,
                        description,
                        difficulty,
                        dueDate: dueDate || null
                    };

                    if (isEditing) {
                        await apiRequest(`/tasks/${task._id}`, {
                            method: "PUT",
                            body: JSON.stringify(payload)
                        });
                    } else {
                        await apiRequest("/tasks", {
                            method: "POST",
                            body: JSON.stringify(payload)
                        });
                    }

                    closeModal();

                    await loadTasks();

                    notify(
                        isEditing
                            ? "Task updated successfully!"
                            : "Your new task has been created!"
                    );

                } catch (error) {

                    saveButton.disabled = false;

                    saveButton.textContent =
                        isEditing ? "Save Changes" : "Create Task";

                    notify(error.message, "error");
                }
            }
        );
    }


    // ========================================
    // DELETE TASK CONFIRMATION
    // ========================================

    function confirmDelete(taskId) {

        const overlay = document.createElement("div");
        overlay.className = "task-modal-overlay";

        overlay.innerHTML = `
            <div class="task-modal" style="max-width:390px;text-align:center;">
                <div style="font-size:38px;margin-bottom:15px;">🗑️</div>

                <h2 style="color:#342642;font-size:20px;margin-bottom:10px;">
                    Delete this task?
                </h2>

                <p style="color:#928a9e;font-size:12px;line-height:1.6;">
                    This task will be permanently removed from your board.
                </p>

                <div class="modal-actions" style="justify-content:center;">
                    <button class="modal-cancel" id="cancelDelete">
                        Keep Task
                    </button>

                    <button class="modal-save" id="confirmDelete"
                        style="background:#d75c70;">
                        Yes, Delete
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        overlay.querySelector("#cancelDelete").addEventListener(
            "click", () => overlay.remove()
        );

        overlay.addEventListener("click", event => {
            if (event.target === overlay) overlay.remove();
        });

        overlay.querySelector("#confirmDelete").addEventListener(
            "click",
            async function () {

                const button = this;

                button.disabled = true;
                button.textContent = "Deleting...";

                try {
                    await apiRequest(`/tasks/${taskId}`, {
                        method: "DELETE"
                    });

                    overlay.remove();

                    await loadTasks();

                    notify("Task deleted successfully!");

                } catch (error) {

                    button.disabled = false;
                    button.textContent = "Yes, Delete";

                    notify(error.message, "error");
                }
            }
        );
    }


    // ========================================
    // REPORTS
    // ========================================

    function renderReports() {

        const total = tasks.length;

        const completed = tasks.filter(
            task => task.status === "done"
        ).length;

        const pending = tasks.filter(
            task => task.status === "todo"
        ).length;

        const completionRate = total === 0
            ? 0
            : Math.round((completed / total) * 100);

        document.getElementById("reportTotalTasks").textContent = total;
        document.getElementById("reportCompletedTasks").textContent = completed;
        document.getElementById("reportPendingTasks").textContent = pending;

        document.getElementById("reportCompletionRate").textContent =
            `${completionRate}%`;


        // DIFFICULTY BREAKDOWN

        const difficultyCounts = {
            Easy: tasks.filter(task => task.difficulty === "Easy").length,
            Medium: tasks.filter(task => task.difficulty === "Medium").length,
            Hard: tasks.filter(task => task.difficulty === "Hard").length
        };

        const difficultyMax = Math.max(total, 1);

        document.getElementById("easyTaskCount").textContent =
            difficultyCounts.Easy;

        document.getElementById("mediumTaskCount").textContent =
            difficultyCounts.Medium;

        document.getElementById("hardTaskCount").textContent =
            difficultyCounts.Hard;

        document.getElementById("easyTaskBar").style.width =
            `${(difficultyCounts.Easy / difficultyMax) * 100}%`;

        document.getElementById("mediumTaskBar").style.width =
            `${(difficultyCounts.Medium / difficultyMax) * 100}%`;

        document.getElementById("hardTaskBar").style.width =
            `${(difficultyCounts.Hard / difficultyMax) * 100}%`;


        // DAILY PLANNED VS COMPLETED (MONDAY TO SUNDAY)
        const chart = document.getElementById("weeklyChart");
        if (!chart) return;

        chart.innerHTML = "";

        const today = new Date();
        const mondayOffset = (today.getDay() + 6) % 7;
        const weekStart = new Date(
            today.getFullYear(), today.getMonth(), today.getDate() - mondayOffset
        );
        const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

        const weeklyData = dayLabels.map((dayLabel, index) => {
            const dayDate = new Date(
                weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + index
            );
            const dayKey = getDateKey(dayDate);
            const dayTasks = tasks.filter(
                task => task.dueDate && databaseDateKey(task.dueDate) === dayKey
            );
            const planned = dayTasks.length;
            const completed = dayTasks.filter(task => task.status === "done").length;
            const percentage = planned === 0 ? 0 : Math.round((completed / planned) * 100);
            return { dayLabel, planned, completed, percentage };
        });

        weeklyData.forEach(day => {
            const item = document.createElement("div");
            item.className = "weekly-bar-item";

            const percentage = document.createElement("span");
            percentage.className = "weekly-bar-value";
            percentage.textContent = `${day.percentage}% complete`;
            percentage.title = `${day.completed} completed out of ${day.planned} planned`;

            const bars = document.createElement("div");
            bars.className = "weekly-day-bars";

            const plannedTrack = document.createElement("div");
            plannedTrack.className = "weekly-bar-track weekly-planned-track";
            plannedTrack.setAttribute("aria-label", `${day.dayLabel}: ${day.planned} planned`);

            const plannedFill = document.createElement("div");
            plannedFill.className = "weekly-bar-fill weekly-planned-fill";
            plannedFill.style.height = day.planned === 0 ? "0%" : "100%";

            const plannedCount = document.createElement("span");
            plannedCount.className = "weekly-count-label";
            plannedCount.textContent = day.planned;
            plannedTrack.append(plannedFill, plannedCount);

            const completedTrack = document.createElement("div");
            completedTrack.className = "weekly-bar-track weekly-completed-track";
            completedTrack.setAttribute("aria-label", `${day.dayLabel}: ${day.completed} completed`);

            const completedFill = document.createElement("div");
            completedFill.className = "weekly-bar-fill weekly-completed-fill";
            completedFill.style.height = day.planned === 0
                ? "0%"
                : `${day.percentage}%`;

            const completedCount = document.createElement("span");
            completedCount.className = "weekly-count-label";
            completedCount.textContent = day.completed;
            completedTrack.append(completedFill, completedCount);

            bars.append(plannedTrack, completedTrack);

            const legend = document.createElement("div");
            legend.className = "weekly-day-legend";
            legend.innerHTML = '<span>Plan</span><span>Done</span>';

            const label = document.createElement("span");
            label.className = "weekly-bar-label";
            label.textContent = day.dayLabel;

            item.append(percentage, bars, legend, label);
            chart.appendChild(item);
        });

    }


    // ========================================
    // LOAD TASKS
    // ========================================

    async function loadTasks() {

        try {
            tasks = await apiRequest("/tasks");

            renderTasks();
            updateTaskCounts();
            renderReports();

            await loadStreaks();

            renderCalendar();
            renderSelectedDateDetails();

        } catch (error) {
            console.error("Task loading error:", error);
            notify(error.message, "error");
        }
    }


    // ========================================
    // RENDER TASKS
    // ========================================

    function renderTasks() {

        const columns = {
            todo: document.getElementById("todoList"),
            progress: document.getElementById("progressList"),
            done: document.getElementById("doneList")
        };

        const emptyMessages = {
            todo: "✨ No tasks yet. Add your first task!",
            progress: "🚀 Nothing in progress",
            done: "🎉 No completed tasks yet"
        };

        Object.values(columns).forEach(column => {
            if (column) column.innerHTML = "";
        });

        Object.keys(columns).forEach(status => {

            const column = columns[status];

            if (!column) return;

            // Show the nearest due date first; tasks without a due date go last.
            const columnTasks = tasks
                .filter(task => task.status === status)
                .sort((a, b) => {
                    const dateA = a.dueDate ? databaseDateKey(a.dueDate) : '9999-12-31';
                    const dateB = b.dueDate ? databaseDateKey(b.dueDate) : '9999-12-31';
                    return dateA.localeCompare(dateB);
                });

            if (columnTasks.length === 0) {

                const empty = document.createElement("div");

                empty.className = "empty-state";
                empty.textContent = emptyMessages[status];

                column.appendChild(empty);
            }

            columnTasks.forEach(task => {

                const card = document.createElement("div");
                card.className = "task-card";

                const title = document.createElement("h4");
                title.textContent = task.title;

                const description = document.createElement("p");

                description.textContent =
                    task.description || "No description added.";

                const difficulty = document.createElement("span");

                difficulty.className =
                    `task-difficulty ${(task.difficulty || "Medium").toLowerCase()}`;

                difficulty.textContent = task.difficulty || "Medium";

                const dueDate = document.createElement("p");
                dueDate.className = "task-due-date";

                if (task.dueDate) {

                    const date = new Date(task.dueDate);

                    dueDate.textContent =
                        `Due: ${date.toLocaleDateString("en-GB")}`;

                    const deadline = new Date(task.dueDate);

                    deadline.setHours(23, 59, 59, 999);

                    if (status !== "done" && deadline < new Date()) {
                        dueDate.style.color = "#d45463";
                        dueDate.textContent += " · Overdue";
                    }

                } else {
                    dueDate.textContent = "No deadline";
                }

                const actions = document.createElement("div");
                actions.className = "task-actions";

                const editButton = document.createElement("button");

                editButton.textContent = "✎ Edit";

                editButton.addEventListener(
                    "click",
                    () => openTaskModal(task)
                );

                const deleteButton = document.createElement("button");

                deleteButton.textContent = "⌫ Delete";

                deleteButton.addEventListener(
                    "click",
                    () => confirmDelete(task._id)
                );

                const moveButton = document.createElement("button");

                if (status === "todo") {

                    moveButton.textContent = "→ Start";

                    moveButton.addEventListener("click", () =>
                        updateTask(task._id, { status: "progress" })
                    );

                } else if (status === "progress") {

                    moveButton.textContent = "✓ Complete";

                    moveButton.addEventListener("click", () =>
                        updateTask(task._id, { status: "done" })
                    );

                } else {

                    moveButton.textContent = "↺ Reopen";

                    moveButton.addEventListener("click", () =>
                        updateTask(task._id, { status: "todo" })
                    );
                }

                actions.append(editButton, moveButton, deleteButton);

                card.append(
                    title,
                    description,
                    difficulty,
                    dueDate,
                    actions
                );

                column.appendChild(card);
            });
        });
    }


    // ========================================
    // UPDATE COUNTS
    // ========================================

    function updateTaskCounts() {

        const total = tasks.length;

        const completed = tasks.filter(
            task => task.status === "done"
        ).length;

        const inProgress = tasks.filter(
            task => task.status === "progress"
        ).length;

        const pending = tasks.filter(
            task => task.status === "todo"
        ).length;

        document.getElementById("totalTasks").textContent = total;
        document.getElementById("completedTasks").textContent = completed;
        document.getElementById("pendingTasks").textContent = pending;
        document.getElementById("progressTasks").textContent = inProgress;

        document.getElementById("todoCount").textContent = pending;
        document.getElementById("progressCount").textContent = inProgress;
        document.getElementById("doneCount").textContent = completed;
    }


    // ========================================
    // UPDATE TASK STATUS
    // ========================================

    async function updateTask(id, updates) {

        try {
            await apiRequest(`/tasks/${id}`, {
                method: "PUT",
                body: JSON.stringify(updates)
            });

            await loadTasks();

            notify("Task status updated!");

        } catch (error) {
            notify(error.message, "error");
        }
    }


    // ========================================
    // ADD TASK BUTTON
    // ========================================

    const addTaskButton = document.getElementById("addTaskButton");

    if (addTaskButton) {
        addTaskButton.addEventListener(
            "click",
            () => openTaskModal()
        );
    }


    // ========================================
    // DOFINITY LOGOUT POPUP
    // ========================================

    function confirmLogout() {

        if (document.getElementById("logoutPopup")) return;

        const overlay = document.createElement("div");

        overlay.id = "logoutPopup";

        overlay.innerHTML = `
            <div class="logout-modal">
                <div class="logout-icon">
                    <span>↗</span>
                </div>

                <div class="logout-content">
                    <span class="logout-label">DOFINITY ACCOUNT</span>

                    <h2>Leaving So Soon?</h2>

                    <p>
                        You're about to sign out of your workspace.
                        Your tasks and progress will be safely saved.
                    </p>
                </div>

                <div class="logout-actions">
                    <button class="stay-button" id="stayLoggedIn">
                        Stay Logged In
                    </button>

                    <button class="logout-confirm-button" id="confirmLogoutNow">
                        Yes, Logout <span>→</span>
                    </button>
                </div>

                <div class="logout-footer">
                    ✦ &nbsp; Your productivity journey continues next time
                </div>
            </div>
        `;

        let styles = document.getElementById("logoutPopupStyles");

        if (!styles) {
            styles = document.createElement("style");
            styles.id = "logoutPopupStyles";

            styles.textContent = `
                #logoutPopup {
                    position: fixed;
                    inset: 0;
                    z-index: 999999;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    padding: 20px;
                    background: rgba(27, 15, 43, 0.72);
                    backdrop-filter: blur(9px);
                    animation: logoutFade .25s ease;
                }

                #logoutPopup .logout-modal {
                    width: 100%;
                    max-width: 420px;
                    padding: 35px 30px 25px;
                    border-radius: 26px;
                    background: linear-gradient(145deg, #ffffff, #f5efff);
                    box-shadow: 0 25px 80px rgba(0,0,0,.3);
                    text-align: center;
                    animation: logoutEnter .35s ease;
                }

                #logoutPopup .logout-icon {
                    width: 76px;
                    height: 76px;
                    margin: 0 auto 22px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 23px;
                    background: linear-gradient(135deg, #7138c8, #bd69e8);
                    color: white;
                    font-size: 39px;
                    box-shadow: 0 10px 25px rgba(125,65,190,.3);
                }

                #logoutPopup .logout-label {
                    color: #8953c8;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 3px;
                }

                #logoutPopup h2 {
                    margin: 12px 0;
                    color: #30203f;
                    font-size: 27px;
                    font-weight: 800;
                }

                #logoutPopup .logout-content p {
                    color: #82778e;
                    font-size: 14px;
                    line-height: 1.7;
                    margin: 0 auto 27px;
                    max-width: 310px;
                }

                #logoutPopup .logout-actions {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                #logoutPopup button {
                    width: 100%;
                    padding: 15px;
                    border-radius: 13px;
                    font-size: 14px;
                    font-weight: 700;
                    cursor: pointer;
                    transition: .25s ease;
                }

                #logoutPopup .stay-button {
                    background: white;
                    border: 1px solid #d9c8ed;
                    color: #7445a8;
                }

                #logoutPopup .stay-button:hover {
                    background: #f0e6fc;
                    transform: translateY(-2px);
                }

                #logoutPopup .logout-confirm-button {
                    border: none;
                    color: white;
                    background: linear-gradient(110deg, #7138c8, #a85cdd, #d16cbb);
                    box-shadow: 0 7px 20px rgba(125,65,190,.25);
                }

                #logoutPopup .logout-confirm-button:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 10px 25px rgba(125,65,190,.4);
                }

                #logoutPopup .logout-confirm-button span {
                    margin-left: 8px;
                    font-size: 18px;
                }

                #logoutPopup .logout-footer {
                    margin-top: 23px;
                    color: #a399ae;
                    font-size: 10px;
                }

                @keyframes logoutFade {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }

                @keyframes logoutEnter {
                    from {
                        opacity: 0;
                        transform: translateY(20px) scale(.94);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                @media(max-width:480px) {
                    #logoutPopup .logout-modal {
                        padding: 28px 22px 22px;
                    }

                    #logoutPopup h2 {
                        font-size: 23px;
                    }
                }
            `;

            document.head.appendChild(styles);
        }

        document.body.appendChild(overlay);

        document.getElementById("stayLoggedIn").addEventListener(
            "click",
            () => overlay.remove()
        );

        document.getElementById("confirmLogoutNow").addEventListener(
            "click",
            async () => {

                try {
                    await signOut(auth);
                } catch (error) {
                    console.error("Logout error:", error);
                    notify("Unable to log out. Please try again.", "error");
                    return;
                }

                overlay.innerHTML = `
                    <div class="logout-modal">
                        <div class="logout-icon">✓</div>

                        <span class="logout-label">DOFINITY ACCOUNT</span>

                        <h2>See You Again!</h2>

                        <p>
                            You've successfully logged out.
                            Keep making progress wherever you go!
                        </p>

                        <button class="logout-confirm-button" id="finishLogout">
                            Back to Login →
                        </button>
                    </div>
                `;

                document.getElementById("finishLogout").addEventListener(
                    "click",
                    () => {
                        window.location.href = "index.html";
                    }
                );
            }
        );
    }


    // SIDEBAR LOGOUT BUTTON

    const logoutButton = document.getElementById("logoutButton");

    if (logoutButton) {
        logoutButton.addEventListener("click", confirmLogout);
    }


    // SETTINGS LOGOUT BUTTON

    const settingsLogoutButton =
        document.getElementById("settingsLogoutButton");

    if (settingsLogoutButton) {
        settingsLogoutButton.addEventListener("click", confirmLogout);
    }


    // ========================================
    // CALENDAR FUNCTIONALITY
    // ========================================

    let events = [];

    let calendarDate = new Date();

    let selectedDate = getDateKey(new Date());


    // ========================================
    // LOAD IMPORTANT EVENTS
    // ========================================

    async function loadEvents() {

        try {
            events = await apiRequest("/events");

            renderCalendar();
            renderImportantEvents();
            renderSelectedDateDetails();

        } catch (error) {
            console.error("Event loading error:", error);
            notify(error.message, "error");
        }
    }


    // ========================================
    // RENDER MONTHLY CALENDAR
    // ========================================

    function renderCalendar() {

        const grid = document.getElementById("calendarGrid");

        const heading =
            document.getElementById("calendarMonthYear");

        if (!grid || !heading) return;

        const year = calendarDate.getFullYear();
        const month = calendarDate.getMonth();

        heading.textContent = calendarDate.toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric"
        });

        grid.innerHTML = "";

        const firstDay = new Date(year, month, 1);

        const startDate = new Date(
            year,
            month,
            1 - firstDay.getDay()
        );

        const todayKey = getDateKey(new Date());

        for (let i = 0; i < 42; i++) {

            const cellDate = new Date(
                startDate.getFullYear(),
                startDate.getMonth(),
                startDate.getDate() + i
            );

            const dateKey = getDateKey(cellDate);

            const dayTasks = tasks.filter(task =>
                databaseDateKey(task.dueDate) === dateKey
            );

            const dayEvents = events.filter(event =>
                databaseDateKey(event.eventDate) === dateKey
            );

            const dayButton = document.createElement("button");

            dayButton.type = "button";
            dayButton.className = "calendar-day";

            if (cellDate.getMonth() !== month) {
                dayButton.classList.add("other-month");
            }

            if (dateKey === todayKey) {
                dayButton.classList.add("today");
            }

            if (dateKey === selectedDate) {
                dayButton.classList.add("selected");
            }

            const dayNumber = document.createElement("span");

            dayNumber.className = "calendar-day-number";
            dayNumber.textContent = cellDate.getDate();

            dayButton.appendChild(dayNumber);


            // TASK MARKERS

            dayTasks.slice(0, 2).forEach(task => {

                const marker = document.createElement("span");

                marker.className =
                    "calendar-event-marker task-marker";

                marker.textContent = task.title;
                marker.title = `Task: ${task.title}`;

                dayButton.appendChild(marker);
            });


            // IMPORTANT EVENT MARKERS

            dayEvents.slice(0, 2).forEach(event => {

                const marker = document.createElement("span");

                marker.className =
                    "calendar-event-marker event-marker";

                marker.textContent = event.title;
                marker.title = `Event: ${event.title}`;

                dayButton.appendChild(marker);
            });


            // ADDITIONAL ITEMS INDICATOR

            const remaining = dayTasks.length + dayEvents.length - 4;

            if (remaining > 0) {

                const more = document.createElement("span");

                more.className = "calendar-event-marker";
                more.textContent = `+${remaining} more`;
                more.style.color = "#81758f";

                dayButton.appendChild(more);
            }


            // SELECT A DATE

            dayButton.addEventListener("click", () => {

                selectedDate = dateKey;

                calendarDate = new Date(
                    cellDate.getFullYear(),
                    cellDate.getMonth(),
                    1
                );

                renderCalendar();
                renderSelectedDateDetails();
            });

            grid.appendChild(dayButton);
        }
    }


    // ========================================
    // DISPLAY SELECTED DATE TASKS AND EVENTS
    // ========================================

    function renderSelectedDateDetails() {

        const heading =
            document.getElementById("selectedDateHeading");

        const taskContainer =
            document.getElementById("selectedDateTasks");

        const eventContainer =
            document.getElementById("selectedDateEvents");

        if (!heading || !taskContainer || !eventContainer) return;

        heading.textContent = formatDateKey(selectedDate, {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

        const selectedTasks = tasks.filter(task =>
            databaseDateKey(task.dueDate) === selectedDate
        );

        const selectedEvents = events.filter(event =>
            databaseDateKey(event.eventDate) === selectedDate
        );

        taskContainer.innerHTML = "";
        eventContainer.innerHTML = "";


        // DISPLAY TASKS

        if (selectedTasks.length === 0) {

            taskContainer.innerHTML =
                '<p class="calendar-empty">No task deadlines for this date.</p>';

        } else {

            selectedTasks.forEach(task => {

                const item = document.createElement("div");

                item.className =
                    "calendar-detail-item task-detail";

                const title = document.createElement("strong");

                title.textContent = task.title;

                const description = document.createElement("p");

                description.textContent =
                    `${task.status === "done" ? "Completed" :
                    task.status === "progress" ? "In Progress" :
                    "To Do"} · ${task.difficulty}`;

                item.append(title, description);

                taskContainer.appendChild(item);
            });
        }


        // DISPLAY IMPORTANT EVENTS

        if (selectedEvents.length === 0) {

            eventContainer.innerHTML =
                '<p class="calendar-empty">No important events for this date.</p>';

        } else {

            selectedEvents.forEach(event => {

                const item = document.createElement("div");

                item.className =
                    "calendar-detail-item event-detail";

                const title = document.createElement("strong");

                title.textContent = event.title;

                const description = document.createElement("p");

                description.textContent =
                    event.description || "No description added.";

                item.append(title, description);

                eventContainer.appendChild(item);
            });
        }
    }


    // ========================================
    // DISPLAY ALL SAVED IMPORTANT EVENTS
    // ========================================

    function renderImportantEvents() {

        const container =
            document.getElementById("importantEventsList");

        if (!container) return;

        container.innerHTML = "";

        if (events.length === 0) {

            container.innerHTML =
                '<p class="calendar-empty">No important events added yet.</p>';

            return;
        }

        const sortedEvents = [...events].sort((a, b) =>
            databaseDateKey(a.eventDate)
                .localeCompare(databaseDateKey(b.eventDate))
        );

        sortedEvents.forEach(event => {

            const card = document.createElement("div");

            card.className = "saved-event-item";

            const info = document.createElement("div");

            info.className = "saved-event-info";

            const title = document.createElement("h4");

            title.textContent = event.title;

            const date = document.createElement("p");

            date.className = "saved-event-date";

            date.textContent =
                formatDateKey(databaseDateKey(event.eventDate));

            const description = document.createElement("p");

            description.textContent =
                event.description || "No description added.";

            info.append(title, date, description);

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.className = "delete-event-button";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", () =>
                confirmDeleteEvent(event._id)
            );

            card.append(info, deleteButton);

            container.appendChild(card);
        });
    }


    // ========================================
    // ADD IMPORTANT EVENT
    // ========================================

    const importantEventForm =
        document.getElementById("importantEventForm");

    if (importantEventForm) {

        importantEventForm.addEventListener(
            "submit",
            async function (event) {

                event.preventDefault();

                const titleInput =
                    document.getElementById("eventTitle");

                const dateInput =
                    document.getElementById("eventDate");

                const descriptionInput =
                    document.getElementById("eventDescription");

                const submitButton =
                    importantEventForm.querySelector('button[type="submit"]');

                const title = titleInput.value.trim();

                const eventDate = dateInput.value;

                const description = descriptionInput.value.trim();

                if (!title || !eventDate) {

                    notify(
                        "Please enter an event title and date.",
                        "error"
                    );

                    return;
                }

                submitButton.disabled = true;
                submitButton.textContent = "Saving...";

                try {

                    await apiRequest("/events", {
                        method: "POST",
                        body: JSON.stringify({
                            title,
                            eventDate,
                            description
                        })
                    });

                    importantEventForm.reset();

                    await loadEvents();

                    selectedDate = eventDate;

                    const [year, month, day] =
                        eventDate.split("-").map(Number);

                    calendarDate = new Date(year, month - 1, 1);

                    renderCalendar();
                    renderSelectedDateDetails();

                    notify("Important event added successfully!");

                } catch (error) {

                    notify(error.message, "error");

                } finally {

                    submitButton.disabled = false;

                    submitButton.textContent =
                        "+ Add Important Event";
                }
            }
        );
    }


    // ========================================
    // DELETE IMPORTANT EVENT
    // ========================================

    function confirmDeleteEvent(eventId) {

        const overlay = document.createElement("div");

        overlay.className = "task-modal-overlay";

        const modal = document.createElement("div");

        modal.className = "task-modal";
        modal.style.maxWidth = "390px";
        modal.style.textAlign = "center";

        modal.innerHTML = `
            <div style="font-size:38px;margin-bottom:15px;">📅</div>

            <h2 style="color:#342642;font-size:20px;margin-bottom:10px;">
                Delete this event?
            </h2>

            <p style="color:#928a9e;font-size:12px;line-height:1.6;">
                This important event will be permanently removed.
            </p>

            <div class="modal-actions" style="justify-content:center;">
                <button type="button" class="modal-cancel"
                    id="cancelEventDelete">
                    Keep Event
                </button>

                <button type="button" class="modal-save"
                    id="confirmEventDelete"
                    style="background:#d75c70;">
                    Yes, Delete
                </button>
            </div>
        `;

        overlay.appendChild(modal);

        document.body.appendChild(overlay);

        modal.querySelector("#cancelEventDelete").addEventListener(
            "click",
            () => overlay.remove()
        );

        overlay.addEventListener("click", event => {
            if (event.target === overlay) {
                overlay.remove();
            }
        });

        modal.querySelector("#confirmEventDelete").addEventListener(
            "click",
            async function () {

                const button = this;

                button.disabled = true;
                button.textContent = "Deleting...";

                try {

                    await apiRequest(`/events/${eventId}`, {
                        method: "DELETE"
                    });

                    overlay.remove();

                    await loadEvents();

                    notify("Important event deleted successfully!");

                } catch (error) {

                    button.disabled = false;
                    button.textContent = "Yes, Delete";

                    notify(error.message, "error");
                }
            }
        );
    }


    // ========================================
    // PREVIOUS MONTH
    // ========================================

    const previousMonthButton =
        document.getElementById("previousMonth");

    if (previousMonthButton) {
        previousMonthButton.addEventListener("click", () => {

            calendarDate = new Date(
                calendarDate.getFullYear(),
                calendarDate.getMonth() - 1,
                1
            );

            renderCalendar();
        });
    }


    // ========================================
    // NEXT MONTH
    // ========================================

    const nextMonthButton =
        document.getElementById("nextMonth");

    if (nextMonthButton) {
        nextMonthButton.addEventListener("click", () => {

            calendarDate = new Date(
                calendarDate.getFullYear(),
                calendarDate.getMonth() + 1,
                1
            );

            renderCalendar();
        });
    }


    // ========================================
    // SIDEBAR NAVIGATION
    // ========================================

    document.querySelectorAll(".menu-item").forEach(item => {

        item.addEventListener("click", function (event) {

            event.preventDefault();

            const section = item.dataset.section;

            const sections = {
                tasks: document.getElementById("tasksSection"),
                calendar: document.getElementById("calendarSection"),
                reports: document.getElementById("reportsSection"),
                streaks: document.getElementById("streaksSection"),
                settings: document.getElementById("settingsSection")
            };

            if (!sections[section]) {

                notify(
                    section.charAt(0).toUpperCase() +
                    section.slice(1) +
                    " section is coming soon!"
                );

                return;
            }

            document.querySelectorAll(".menu-item").forEach(menu => {
                menu.classList.remove("active");
            });

            item.classList.add("active");

            Object.entries(sections).forEach(([name, element]) => {

                if (element) {
                    element.hidden = name !== section;
                }
            });

            if (section === "calendar") {
                renderCalendar();
                renderSelectedDateDetails();
                renderImportantEvents();
            }

            if (section === "reports") {
                renderReports();
            }

            if (section === "streaks") {
                loadStreaks();
            }
        });
    });


    // ========================================
    // INITIAL LOAD
    // ========================================

    await loadTasks();
    await loadEvents();

    renderCalendar();
    renderSelectedDateDetails();

});
