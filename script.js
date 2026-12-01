// Configure com a URL e a chave anon/publishable do seu projeto Supabase.
const SUPABASE_URL = "https://fxfznrcwxnrxakgvqbkq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_E_gOXQ5O-zxBTsj68dHKyA_BzMYDpVQ";

const isConfigured = !SUPABASE_URL.startsWith("COLE_AQUI") &&
  !SUPABASE_ANON_KEY.startsWith("COLE_AQUI") &&
  window.supabase?.createClient;

const db = isConfigured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const state = { tasks: [], filter: "all", sort: "created", editingId: null };

const priorityRank = { alta: 0, média: 1, baixa: 2 };
const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

function setStatus(message, type = "") {
  const el = document.querySelector("#statusMessage");
  el.textContent = message;
  el.className = `status-message ${type}`.trim();
}

function updateSummary() {
  const total = state.tasks.length;
  const completed = state.tasks.filter(task => task.completed).length;
  const percent = total ? Math.round(completed / total * 100) : 0;
  document.querySelector("#taskCount").textContent = `${total} ${total === 1 ? "tarefa" : "tarefas"}`;
  document.querySelector("#progressPercent").textContent = `${percent}%`;
  document.querySelector("#progressBar").style.width = `${percent}%`;
  document.querySelector("#progressText").textContent = total
    ? `${completed} de ${total} tarefas concluídas`
    : "Adicione sua primeira tarefa para começar.";
}

function visibleTasks() {
  let tasks = [...state.tasks];
  if (state.filter === "pending") tasks = tasks.filter(task => !task.completed);
  if (state.filter === "done") tasks = tasks.filter(task => task.completed);
  if (state.sort === "due") tasks.sort((a, b) => (a.due_date || "9999-12-31").localeCompare(b.due_date || "9999-12-31"));
  if (state.sort === "priority") tasks.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
  if (state.sort === "created") tasks.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return tasks;
}

class TaskForm extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }
  connectedCallback() { this.render(); }
  render(task = null) {
    this.shadowRoot.innerHTML = `
      <style>
        :host{display:block}.form{padding:18px;background:var(--surface-soft);border:1px solid var(--line);border-radius:15px}
        .fields{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:9px}
        input,select{width:100%;min-width:0;padding:11px 12px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--text);font:12px "DM Sans",sans-serif;outline:none}
        input:focus,select:focus{border-color:var(--accent)}input::placeholder{color:var(--muted)}
        .actions{display:flex;justify-content:flex-end;gap:8px;margin-top:10px}
        button{border:0;border-radius:9px;padding:10px 17px;font:600 11px "DM Sans",sans-serif}
        .submit{background:var(--accent);color:white}.submit:hover{filter:brightness(.94)}
        .cancel{background:var(--surface);color:var(--muted);border:1px solid var(--line)}
        @media(max-width:650px){.fields{grid-template-columns:1fr 1fr}.fields input:first-child{grid-column:1/-1}}
      </style>
      <form class="form">
        <div class="fields">
          <input name="title" maxlength="120" placeholder="O que você precisa fazer?" aria-label="Título da tarefa" required value="${escapeHTML(task?.title || "")}">
          <input name="category" maxlength="40" placeholder="Categoria" aria-label="Categoria" value="${escapeHTML(task?.category || "")}">
          <select name="priority" aria-label="Prioridade">
            <option value="baixa" ${task?.priority === "baixa" ? "selected" : ""}>Prioridade baixa</option>
            <option value="média" ${!task || task.priority === "média" ? "selected" : ""}>Prioridade média</option>
            <option value="alta" ${task?.priority === "alta" ? "selected" : ""}>Prioridade alta</option>
          </select>
          <input type="date" name="due_date" aria-label="Data de vencimento" value="${task?.due_date || ""}">
        </div>
        <div class="actions">
          ${task ? '<button class="cancel" type="button">Cancelar</button>' : ""}
          <button class="submit" type="submit">${task ? "Salvar alterações" : "+ Adicionar tarefa"}</button>
        </div>
      </form>`;
    this.shadowRoot.querySelector("form").addEventListener("submit", event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const title = String(data.get("title") || "").trim();
      if (!title) return;
      this.dispatchEvent(new CustomEvent("task-submit", {
        bubbles: true, composed: true,
        detail: { title, category: String(data.get("category") || "").trim(),
          priority: String(data.get("priority")), due_date: String(data.get("due_date") || "") || null }
      }));
    });
    this.shadowRoot.querySelector(".cancel")?.addEventListener("click", () => {
      this.dispatchEvent(new CustomEvent("task-cancel", { bubbles: true, composed: true }));
    });
  }
}

class TaskList extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }
  connectedCallback() { this.render([]); }
  render(tasks) {
    const rows = tasks.map(task => {
      const due = task.due_date ? new Date(`${task.due_date}T00:00:00`).toLocaleDateString("pt-BR") : "Sem vencimento";
      return `<article class="task ${task.completed ? "completed" : ""}" data-id="${escapeHTML(task.id)}">
        <button class="check" data-action="toggle" aria-label="${task.completed ? "Marcar como pendente" : "Marcar como concluída"}">${task.completed ? "✓" : ""}</button>
        <div class="task-main">
          <h3>${escapeHTML(task.title)}</h3>
          <div class="meta">
            ${task.category ? `<span class="category">${escapeHTML(task.category)}</span>` : ""}
            <span class="priority ${task.priority}">${escapeHTML(task.priority)}</span>
            <span class="due">${due}</span>
          </div>
        </div>
        <div class="task-actions">
          <button data-action="edit" aria-label="Editar tarefa" title="Editar">✎</button>
          <button data-action="delete" aria-label="Excluir tarefa" title="Excluir">×</button>
        </div>
      </article>`;
    }).join("");
    this.shadowRoot.innerHTML = `
      <style>
        :host{display:block}.empty{padding:35px 15px;text-align:center;color:var(--muted);font-size:12px}
        .task{display:flex;align-items:center;gap:13px;padding:15px 13px;border:1px solid var(--line);border-radius:13px;margin-bottom:9px;background:var(--surface);transition:border .2s}
        .task:hover{border-color:var(--accent)}.check{flex:0 0 21px;width:21px;height:21px;border:1.5px solid var(--line);border-radius:7px;background:var(--surface);color:white;font-weight:700;padding:0}
        .completed .check{background:var(--green);border-color:var(--green)}.task-main{min-width:0;flex:1}
        h3{font-size:13px;font-weight:600;margin:0 0 7px;overflow-wrap:anywhere}.completed h3{text-decoration:line-through;color:var(--muted)}
        .meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap;color:var(--muted);font-size:10px}
        .category,.priority{padding:4px 7px;border-radius:5px;background:var(--surface-soft)}
        .priority.alta{color:#d75c5c;background:#fff0f0}.priority.média{color:#b17b22;background:#fff7e7}.priority.baixa{color:#258d70;background:#eaf8f2}
        :host-context([data-theme="dark"]) .priority.alta{background:#4a2d37;color:#ffaaaa}
        :host-context([data-theme="dark"]) .priority.média{background:#4b402c;color:#f2cb83}
        :host-context([data-theme="dark"]) .priority.baixa{background:#24463c;color:#91dfc2}
        .task-actions{display:flex;gap:4px}.task-actions button{width:29px;height:29px;border:0;border-radius:8px;background:transparent;color:var(--muted);font-size:17px}
        .task-actions button:hover{background:var(--surface-soft);color:var(--accent)}
        @media(max-width:430px){.task{gap:9px;padding:12px 9px}.task-actions{gap:0}.task-actions button{width:25px}}
      </style>
      ${rows || '<div class="empty">Nenhuma tarefa por aqui. Que tal adicionar uma?</div>'}`;
    this.shadowRoot.querySelectorAll("[data-action]").forEach(button => {
      button.addEventListener("click", () => {
        const taskEl = button.closest(".task");
        this.dispatchEvent(new CustomEvent("task-action", {
          bubbles: true, composed: true,
          detail: { action: button.dataset.action, id: taskEl.dataset.id }
        }));
      });
    });
  }
}
customElements.define("task-form", TaskForm);
customElements.define("task-list", TaskList);

const form = document.querySelector("task-form");
const list = document.querySelector("task-list");

async function loadTasks() {
  if (!db) {
    setStatus("Configure a URL e a chave do Supabase no início do script.js.", "error");
    updateSummary();
    list.render([]);
    return;
  }
  setStatus("Carregando tarefas...");
  const { data, error } = await db.from("tasks").select("*").order("created_at", { ascending: false });
  if (error) {
    console.error(error);
    setStatus(`Não foi possível carregar as tarefas: ${error.message}`, "error");
    return;
  }
  state.tasks = data || [];
  render();
  setStatus(state.tasks.length ? "" : "Sua lista está vazia. Adicione uma tarefa para começar.");
}

function render() {
  list.render(visibleTasks());
  updateSummary();
}

async function saveTask(data) {
  if (!db) return setStatus("Configure o Supabase antes de salvar tarefas.", "error");
  setStatus("Salvando...");
  const { error } = state.editingId
    ? await db.from("tasks").update(data).eq("id", state.editingId)
    : await db.from("tasks").insert(data);
  if (error) {
    console.error(error);
    setStatus(`Erro ao salvar: ${error.message}`, "error");
    return;
  }
  state.editingId = null;
  form.render();
  await loadTasks();
  setStatus("Tarefa salva com sucesso.");
}

form.addEventListener("task-submit", event => saveTask(event.detail));
form.addEventListener("task-cancel", () => { state.editingId = null; form.render(); });

list.addEventListener("task-action", async event => {
  const { action, id } = event.detail;
  const task = state.tasks.find(item => String(item.id) === String(id));
  if (!task || !db) return;
  if (action === "edit") {
    state.editingId = task.id;
    form.render(task);
    form.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  if (action === "toggle") {
    setStatus("Atualizando tarefa...");
    const { error } = await db.from("tasks").update({ completed: !task.completed }).eq("id", task.id);
    if (error) { console.error(error); return setStatus(`Erro ao atualizar: ${error.message}`, "error"); }
    await loadTasks();
  }
  if (action === "delete") {
    if (!confirm(`Excluir a tarefa "${task.title}"?`)) return;
    setStatus("Excluindo tarefa...");
    const { error } = await db.from("tasks").delete().eq("id", task.id);
    if (error) { console.error(error); return setStatus(`Erro ao excluir: ${error.message}`, "error"); }
    await loadTasks();
    setStatus("Tarefa excluída.");
  }
});

document.querySelectorAll(".filter-tab").forEach(button => {
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter;
    document.querySelectorAll(".filter-tab").forEach(tab => tab.classList.toggle("active", tab === button));
    render();
  });
});
document.querySelector("#sortSelect").addEventListener("change", event => {
  state.sort = event.target.value;
  render();
});

document.querySelector("#themeToggle").addEventListener("click", () => {
  const root = document.documentElement;
  const dark = root.dataset.theme !== "dark";
  root.dataset.theme = dark ? "dark" : "light";
  document.querySelector("#themeIcon").textContent = dark ? "☀" : "☾";
  document.querySelector('meta[name="theme-color"]').content = dark ? "#151624" : "#f5f6fa";
});

loadTasks();
