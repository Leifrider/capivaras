const STORAGE_KEY = "capivaras_tasks_v1";
const THEME_KEY = "capivaras_theme_v1";

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [
  { id: 1, title: "Tomar um café e revisar as prioridades do dia", priority: "low", completed: true, createdAt: Date.now() - 3600000 },
  { id: 2, title: "Organizar o backlog da semana com calma", priority: "medium", completed: false, createdAt: Date.now() - 1800000 },
  { id: 3, title: "Entregar apresentação do projeto", priority: "high", completed: false, createdAt: Date.now() }
];

let currentFilter = "all";
let currentSort = "newest";

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const prioritySelect = document.getElementById("prioritySelect");
const taskList = document.getElementById("taskList");
const taskCountBadge = document.getElementById("taskCountBadge");
const progressPercent = document.getElementById("progressPercent");
const progressFill = document.getElementById("progressFill");
const progressSummary = document.getElementById("progressSummary");
const statusMessage = document.getElementById("statusMessage");
const sortSelect = document.getElementById("sortSelect");
const filterTabs = document.querySelectorAll(".filter-tab");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const themeLabel = document.getElementById("themeLabel");

function applyTheme(theme) {
  if (theme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
    themeIcon.textContent = "☀️";
    themeLabel.textContent = "Modo claro";
  } else {
    document.documentElement.removeAttribute("data-theme");
    themeIcon.textContent = "🌙";
    themeLabel.textContent = "Modo escuro";
  }
  localStorage.setItem(THEME_KEY, theme);
}

const savedTheme = localStorage.getItem(THEME_KEY) || "light";
applyTheme(savedTheme);

themeToggle.addEventListener("click", () => {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  applyTheme(isDark ? "light" : "dark");
});

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function showStatus(msg, isError = false) {
  statusMessage.textContent = msg;
  statusMessage.classList.toggle("error", isError);
  if (msg) {
    setTimeout(() => {
      if (statusMessage.textContent === msg) statusMessage.textContent = "";
    }, 3000);
  }
}

function getPriorityWeight(p) {
  if (p === "high") return 3;
  if (p === "medium") return 2;
  return 1;
}

function getPriorityLabel(p) {
  if (p === "high") return "Urgente";
  if (p === "medium") return "Normal";
  return "Tranquila";
}

function updateProgress() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  taskCountBadge.textContent = `${total} ${total === 1 ? "tarefa" : "tarefas"}`;
  progressPercent.textContent = `${percent}%`;
  progressFill.style.width = `${percent}%`;

  if (total === 0) {
    progressSummary.textContent = "Nenhuma tarefa por aqui. Hora de relaxar na lagoa.";
  } else if (completed === total) {
    progressSummary.textContent = "Tudo concluído! Dia finalizado no melhor estilo capivara.";
  } else {
    progressSummary.textContent = `${completed} de ${total} concluídas. Siga no seu ritmo.`;
  }
}

function renderTasks() {
  let filtered = [...tasks];

  if (currentFilter === "pending") {
    filtered = filtered.filter(t => !t.completed);
  } else if (currentFilter === "completed") {
    filtered = filtered.filter(t => t.completed);
  }

  if (currentSort === "priority") {
    filtered.sort((a, b) => getPriorityWeight(b.priority) - getPriorityWeight(a.priority));
  } else if (currentSort === "alpha") {
    filtered.sort((a, b) => a.title.localeCompare(b.title));
  } else {
    filtered.sort((a, b) => b.createdAt - a.createdAt);
  }

  taskList.innerHTML = "";

  if (filtered.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "Nenhuma tarefa encontrada neste filtro.";
    taskList.appendChild(empty);
  } else {
    filtered.forEach(task => {
      const li = document.createElement("li");
      li.className = `task-item ${task.completed ? "completed" : ""}`;

      li.innerHTML = `
        <div class="task-left">
          <button type="button" class="task-check" aria-label="Marcar tarefa como concluída">
            ${task.completed ? "✓" : ""}
          </button>
          <span class="task-title"></span>
        </div>
        <div class="task-right">
          <span class="priority-badge priority-${task.priority}">${getPriorityLabel(task.priority)}</span>
          <button type="button" class="btn-delete" aria-label="Excluir tarefa" title="Excluir">✕</button>
        </div>
      `;

      li.querySelector(".task-title").textContent = task.title;

      li.querySelector(".task-check").addEventListener("click", () => {
        task.completed = !task.completed;
        saveTasks();
        renderTasks();
      });

      li.querySelector(".btn-delete").addEventListener("click", () => {
        tasks = tasks.filter(t => t.id !== task.id);
        saveTasks();
        renderTasks();
        showStatus("Tarefa removida.");
      });

      taskList.appendChild(li);
    });
  }

  updateProgress();
}

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = taskInput.value.trim();
  if (!title) return;

  tasks.unshift({
    id: Date.now(),
    title,
    priority: prioritySelect.value,
    completed: false,
    createdAt: Date.now()
  });

  taskInput.value = "";
  saveTasks();
  renderTasks();
  showStatus("Tarefa adicionada com sucesso.");
});

filterTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    filterTabs.forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    currentFilter = tab.dataset.filter;
    renderTasks();
  });
});

sortSelect.addEventListener("change", () => {
  currentSort = sortSelect.value;
  renderTasks();
});

renderTasks();
