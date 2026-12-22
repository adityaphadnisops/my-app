const form = document.querySelector("#task-form");
const titleInput = document.querySelector("#title");
const dueAtInput = document.querySelector("#dueAt");
const message = document.querySelector("#form-message");
const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const taskCount = document.querySelector("#task-count");
const reminderSection = document.querySelector("#reminder-section");
const reminderList = document.querySelector("#reminder-list");

function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

async function api(path, options) {
  const response = await fetch(`/api${path}`, {
    headers: { "content-type": "application/json" },
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

function renderTasks(tasks) {
  taskList.replaceChildren();
  emptyState.hidden = tasks.length > 0;
  taskCount.textContent = String(tasks.filter((task) => !task.completedAt).length);

  for (const task of tasks) {
    const row = document.createElement("article");
    row.className = `task${task.completedAt ? " done" : ""}`;

    const check = document.createElement("button");
    check.className = "task-check";
    check.type = "button";
    check.setAttribute("aria-label", task.completedAt ? "Task completed" : `Complete ${task.title}`);
    check.textContent = task.completedAt ? "✓" : "";
    check.disabled = Boolean(task.completedAt);
    check.addEventListener("click", async () => {
      check.disabled = true;
      try {
        await api(`/tasks/${task.id}/complete`, { method: "PATCH" });
        await refresh();
      } catch (error) {
        message.textContent = error.message;
        check.disabled = false;
      }
    });

    const content = document.createElement("div");
    content.className = "task-content";
    const name = document.createElement("p");
    name.className = "task-title";
    name.textContent = task.title;
    content.append(name);

    if (task.dueAt) {
      const due = document.createElement("p");
      due.className = "task-meta";
      due.textContent = `${task.completedAt ? "Due" : "Due"} ${formatDate(task.dueAt)}`;
      content.append(due);
    }

    row.append(check, content);
    if (task.completedAt) {
      const badge = document.createElement("span");
      badge.className = "badge complete";
      badge.textContent = "Completed";
      row.append(badge);
    } else if (task.reminderSent) {
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = "Reminder sent";
      row.append(badge);
    }
    taskList.append(row);
  }
}

async function refreshReminders() {
  const reminders = await api("/reminders");
  reminderList.replaceChildren();
  reminderSection.hidden = reminders.length === 0;

  for (const reminder of reminders) {
    const item = document.createElement("li");
    item.textContent = `${reminder.title} · ${formatDate(reminder.sentAt)}`;
    reminderList.append(item);
  }
}

async function refresh() {
  const tasks = await api("/tasks");
  renderTasks(tasks);
  await refreshReminders();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = "";
  const dueAt = dueAtInput.value ? new Date(dueAtInput.value).toISOString() : null;

  try {
    await api("/tasks", {
      method: "POST",
      body: JSON.stringify({ title: titleInput.value, dueAt })
    });
    form.reset();
    await refresh();
    titleInput.focus();
  } catch (error) {
    message.textContent = error.message;
  }
});

document.querySelector("#refresh").addEventListener("click", async () => {
  message.textContent = "";
  try {
    await refresh();
  } catch (error) {
    message.textContent = error.message;
  }
});

refresh().catch((error) => {
  message.textContent = `Could not connect to the app: ${error.message}`;
});

setInterval(() => {
  refresh().catch((error) => {
    message.textContent = error.message;
  });
}, 10000);
