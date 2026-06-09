import React, { useState, useMemo, useEffect } from "react";

const STORAGE_KEY = "smart-task-manager-v1";

const COLUMNS = [
  { id: "todo", label: "To Do", color: "#7F77DD" },
  { id: "inprogress", label: "In Progress", color: "#1D9E75" },
  { id: "review", label: "Review", color: "#BA7517" },
  { id: "done", label: "Done", color: "#639922" },
];

const PRIORITIES = [
  { id: "low", label: "Low", color: "#1D9E75", bg: "#E1F5EE" },
  { id: "medium", label: "Medium", color: "#BA7517", bg: "#FAEEDA" },
  { id: "high", label: "High", color: "#D85A30", bg: "#FAECE7" },
  { id: "critical", label: "Critical", color: "#A32D2D", bg: "#FCEBEB" },
];

const ALL_TAGS = [
  "Frontend",
  "Backend",
  "Design",
  "Bug",
  "Feature",
  "Docs",
  "Testing",
  "DevOps",
  "Mobile",
  "API",
];

const TAG_COLORS = {
  Frontend: { bg: "#EEEDFE", color: "#3C3489" },
  Backend: { bg: "#E6F1FB", color: "#0C447C" },
  Design: { bg: "#FBEAF0", color: "#72243E" },
  Bug: { bg: "#FCEBEB", color: "#791F1F" },
  Feature: { bg: "#EAF3DE", color: "#27500A" },
  Docs: { bg: "#F1EFE8", color: "#444441" },
  Testing: { bg: "#FAEEDA", color: "#633806" },
  DevOps: { bg: "#E1F5EE", color: "#085041" },
  Mobile: { bg: "#FAECE7", color: "#712B13" },
  API: { bg: "#E6F1FB", color: "#185FA5" },
};

const SAMPLE_TASKS = [
  {
    id: "t1",
    title: "Design system setup",
    description: "Create base components and tokens",
    column: "done",
    priority: "high",
    tags: ["Design", "Frontend"],
    deadline: "2026-06-01",
    createdAt: Date.now() - 86400000 * 5,
  },
  {
    id: "t2",
    title: "Auth API integration",
    description: "Integrate authentication endpoints with frontend",
    column: "inprogress",
    priority: "critical",
    tags: ["Backend", "API"],
    deadline: "2026-06-15",
    createdAt: Date.now() - 86400000 * 3,
  },
  {
    id: "t3",
    title: "Dashboard layout",
    description: "Build responsive dashboard grid",
    column: "inprogress",
    priority: "medium",
    tags: ["Frontend"],
    deadline: "2026-06-18",
    createdAt: Date.now() - 86400000 * 2,
  },
  {
    id: "t4",
    title: "Write unit tests",
    description: "Coverage for service layer functions",
    column: "todo",
    priority: "medium",
    tags: ["Testing", "Backend"],
    deadline: "2026-06-25",
    createdAt: Date.now() - 86400000,
  },
  {
    id: "t5",
    title: "Mobile navigation",
    description: "Bottom navigation for mobile screens",
    column: "todo",
    priority: "high",
    tags: ["Mobile", "Frontend"],
    deadline: "2026-06-28",
    createdAt: Date.now(),
  },
  {
    id: "t6",
    title: "Deploy pipeline",
    description: "Set up CI/CD with GitHub Actions",
    column: "review",
    priority: "high",
    tags: ["DevOps"],
    deadline: "2026-06-12",
    createdAt: Date.now() - 86400000 * 4,
  },
];

function getPriorityInfo(id) {
  return PRIORITIES.find((priority) => priority.id === id) || PRIORITIES[0];
}

function formatDate(str) {
  if (!str) return null;
  const date = new Date(`${str}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function isOverdue(str) {
  if (!str) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const deadline = new Date(`${str}T00:00:00`);
  deadline.setHours(0, 0, 0, 0);

  return deadline < today;
}

function genId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `task-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return SAMPLE_TASKS;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : SAMPLE_TASKS;
  } catch {
    return SAMPLE_TASKS;
  }
}

function buildSuggestions(tasks) {
  const currentTitles = tasks.map((task) => task.title.toLowerCase());
  const hasTag = (tag) => tasks.some((task) => task.tags.includes(tag));
  const hasColumn = (column) => tasks.some((task) => task.column === column);

  const suggestions = [
    {
      title: "Add empty-state UI",
      description: "Design helpful empty states for dashboard and task lists",
      priority: "medium",
      column: "todo",
      tags: ["Design", "Frontend"],
    },
    {
      title: "Create API error handling",
      description: "Show proper messages for failed API requests",
      priority: "high",
      column: hasTag("API") ? "todo" : "inprogress",
      tags: ["API", "Backend"],
    },
    {
      title: "Write regression test cases",
      description: "Test drag-and-drop, filtering, and task creation flows",
      priority: "medium",
      column: "todo",
      tags: ["Testing"],
    },
    {
      title: "Improve mobile responsiveness",
      description: "Optimize board layout for tablet and mobile screens",
      priority: "high",
      column: hasTag("Mobile") ? "todo" : "review",
      tags: ["Mobile", "Frontend"],
    },
    {
      title: "Prepare release notes",
      description: "Document completed features and known limitations",
      priority: "low",
      column: hasColumn("review") ? "review" : "todo",
      tags: ["Docs"],
    },
    {
      title: "Fix overdue task indicators",
      description: "Verify deadline logic and highlight overdue work clearly",
      priority: "high",
      column: "todo",
      tags: ["Bug", "Frontend"],
    },
  ];

  return suggestions
    .filter((suggestion) => !currentTitles.includes(suggestion.title.toLowerCase()))
    .slice(0, 4);
}

export default function SmartTaskManager({ token, user, onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [tasksLoaded, setTasksLoaded] = useState(false);
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterTag, setFilterTag] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [activeDetailTask, setActiveDetailTask] = useState(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    column: "todo",
    priority: "medium",
    tags: [],
    deadline: "",
  });

  useEffect(() => {
    async function fetchTasks() {
      try {
        const response = await fetch("http://localhost:5000/api/tasks", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (response.ok) {
          setTasks(data.tasks.length ? data.tasks : SAMPLE_TASKS);
        } else {
          setTasks(SAMPLE_TASKS);
        }
      } catch (error) {
        setTasks(SAMPLE_TASKS);
      } finally {
        setLoadingTasks(false);
        setTasksLoaded(true);
      }
    }

    fetchTasks();
  }, [token]);

  useEffect(() => {
    if (!tasksLoaded) return;

    fetch("http://localhost:5000/api/tasks", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ tasks }),
    }).catch(() => {});
  }, [tasks, tasksLoaded, token]);

  const stats = useMemo(() => {
    const totalTasks = tasks.length;
    const doneTasks = tasks.filter((task) => task.column === "done").length;
    const overdueTasks = tasks.filter((task) => isOverdue(task.deadline) && task.column !== "done").length;
    const criticalTasks = tasks.filter((task) => task.priority === "critical" && task.column !== "done").length;

    return { totalTasks, doneTasks, overdueTasks, criticalTasks };
  }, [tasks]);

  const openNew = (column = "todo") => {
    setEditTask(null);
    setForm({
      title: "",
      description: "",
      column,
      priority: "medium",
      tags: [],
      deadline: "",
    });
    setShowModal(true);
  };

  const openEdit = (task) => {
    setEditTask(task);
    setForm({
      title: task.title,
      description: task.description,
      column: task.column,
      priority: task.priority,
      tags: task.tags,
      deadline: task.deadline || "",
    });
    setShowModal(true);
    setActiveDetailTask(null);
  };

  const saveTask = () => {
    const title = form.title.trim();
    if (!title) return;

    const cleanTask = {
      ...form,
      title,
      description: form.description.trim(),
      tags: [...new Set(form.tags)],
    };

    if (editTask) {
      setTasks((prev) => prev.map((task) => (task.id === editTask.id ? { ...task, ...cleanTask } : task)));
    } else {
      setTasks((prev) => [...prev, { id: genId(), ...cleanTask, createdAt: Date.now() }]);
    }

    setShowModal(false);
  };

  const deleteTask = (id) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
    setActiveDetailTask(null);
  };

  const toggleTag = (tag) => {
    setForm((current) => ({
      ...current,
      tags: current.tags.includes(tag) ? current.tags.filter((item) => item !== tag) : [...current.tags, tag],
    }));
  };

  const onDragStart = (event, id) => {
    setDraggedId(id);
    event.dataTransfer.effectAllowed = "move";
  };

  const onDragOverCol = (event, colId) => {
    event.preventDefault();
    setDragOverCol(colId);
  };

  const onDrop = (event, colId) => {
    event.preventDefault();

    if (!draggedId) return;

    setTasks((prev) => prev.map((task) => (task.id === draggedId ? { ...task, column: colId } : task)));

    setDraggedId(null);
    setDragOverCol(null);
  };

  const onDragEnd = () => {
    setDraggedId(null);
    setDragOverCol(null);
  };

  const filteredTasks = (colId) => {
    return tasks.filter((task) => {
      const matchesColumn = task.column === colId;
      const matchesPriority = filterPriority === "all" || task.priority === filterPriority;
      const matchesTag = filterTag === "all" || task.tags.includes(filterTag);
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        task.description.toLowerCase().includes(query);

      return matchesColumn && matchesPriority && matchesTag && matchesSearch;
    });
  };

  const getSuggestions = () => {
    setShowAiPanel(true);
    setAiSuggestions(buildSuggestions(tasks));
  };

  const addSuggestion = (suggestion) => {
    setTasks((prev) => [
      ...prev,
      {
        id: genId(),
        title: suggestion.title,
        description: suggestion.description,
        column: suggestion.column,
        priority: suggestion.priority,
        tags: suggestion.tags || [],
        deadline: "",
        createdAt: Date.now(),
      },
    ]);

    setAiSuggestions((prev) => prev.filter((item) => item.title !== suggestion.title));
  };

  const resetBoard = () => {
    const confirmed = window.confirm("Reset board to sample tasks?");
    if (!confirmed) return;
    setTasks(SAMPLE_TASKS);
    setActiveDetailTask(null);
  };

  if (loadingTasks) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Arial, sans-serif" }}>
        <h2>Loading your board...</h2>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--color-background-tertiary, #F6F7FB)", fontFamily: "var(--font-sans, Arial, sans-serif)" }}>
      <div style={{ background: "var(--color-background-primary, #FFFFFF)", borderBottom: "0.5px solid var(--color-border-tertiary, #E5E7EB)", padding: "0 24px" }}>
        <div style={{ maxWidth: 1400, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 56 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 28, height: 28, borderRadius: 8, background: "#7F77DD", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                <rect x="1" y="1" width="5" height="13" rx="1.5" fill="white" opacity="0.9" />
                <rect x="9" y="1" width="5" height="8" rx="1.5" fill="white" opacity="0.7" />
                <rect x="9" y="11" width="5" height="3" rx="1.5" fill="white" opacity="0.5" />
              </svg>
            </div>
            <span style={{ fontWeight: 600, fontSize: 16, color: "var(--color-text-primary, #111827)" }}>
              Smart Task Manager
            </span>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-secondary, #6B7280)" }}>
              {user?.name}
            </span>
            <button onClick={getSuggestions} style={secondaryButtonStyle}>
              ✦ Suggestions
            </button>
            <button onClick={() => openNew()} style={primaryButtonStyle}>
              + New Task
            </button>
            <button onClick={onLogout} style={plainButtonStyle}>
              Logout
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1400, margin: "0 auto", padding: "20px 24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 12, marginBottom: 20 }}>
          {[
            { label: "Total tasks", value: stats.totalTasks, color: "#7F77DD", bg: "#EEEDFE" },
            { label: "Completed", value: stats.doneTasks, color: "#27500A", bg: "#EAF3DE" },
            { label: "Overdue", value: stats.overdueTasks, color: "#A32D2D", bg: "#FCEBEB" },
            { label: "Critical", value: stats.criticalTasks, color: "#712B13", bg: "#FAECE7" },
          ].map((item) => (
            <div key={item.label} style={statCardStyle}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: item.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 600, color: item.color }}>
                {item.value}
              </div>
              <span style={{ fontSize: 13, color: "var(--color-text-secondary, #6B7280)" }}>{item.label}</span>
            </div>
          ))}
        </div>

        <div style={filterBarStyle}>
          <input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search tasks..."
            style={inputStyle}
          />

          <select value={filterPriority} onChange={(event) => setFilterPriority(event.target.value)} style={selectStyle}>
            <option value="all">All priorities</option>
            {PRIORITIES.map((priority) => (
              <option key={priority.id} value={priority.id}>
                {priority.label}
              </option>
            ))}
          </select>

          <select value={filterTag} onChange={(event) => setFilterTag(event.target.value)} style={selectStyle}>
            <option value="all">All tags</option>
            {ALL_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>

          {(filterPriority !== "all" || filterTag !== "all" || searchQuery) && (
            <button
              onClick={() => {
                setFilterPriority("all");
                setFilterTag("all");
                setSearchQuery("");
              }}
              style={plainButtonStyle}
            >
              Clear filters
            </button>
          )}

          <button onClick={resetBoard} style={plainButtonStyle}>
            Reset board
          </button>
        </div>

        {showAiPanel && (
          <div style={suggestionPanelStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <span style={{ fontWeight: 600, fontSize: 14, color: "#26215C" }}>Smart task suggestions</span>
              <button onClick={() => setShowAiPanel(false)} style={closeButtonStyle}>
                ×
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
              {aiSuggestions.map((suggestion) => {
                const priority = getPriorityInfo(suggestion.priority);

                return (
                  <div key={suggestion.title} style={suggestionCardStyle}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "var(--color-text-primary, #111827)", marginBottom: 4 }}>
                      {suggestion.title}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--color-text-secondary, #6B7280)", marginBottom: 8 }}>
                      {suggestion.description}
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                      <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 7px", borderRadius: 6, background: priority.bg, color: priority.color }}>
                        {priority.label}
                      </span>
                      {(suggestion.tags || []).slice(0, 2).map((tag) => {
                        const tagColor = TAG_COLORS[tag] || { bg: "#F1EFE8", color: "#444441" };
                        return (
                          <span key={tag} style={{ fontSize: 11, padding: "2px 7px", borderRadius: 6, background: tagColor.bg, color: tagColor.color }}>
                            {tag}
                          </span>
                        );
                      })}
                    </div>
                    <button onClick={() => addSuggestion(suggestion)} style={addSuggestionButtonStyle}>
                      + Add to board
                    </button>
                  </div>
                );
              })}

              {aiSuggestions.length === 0 && (
                <div style={{ color: "#534AB7", fontSize: 13 }}>
                  No new suggestions right now. Add or move tasks and try again.
                </div>
              )}
            </div>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(250px, 1fr))", gap: 16, alignItems: "start", overflowX: "auto" }}>
          {COLUMNS.map((column) => {
            const columnTasks = filteredTasks(column.id);
            const isDragOver = dragOverCol === column.id;

            return (
              <div
                key={column.id}
                onDragOver={(event) => onDragOverCol(event, column.id)}
                onDrop={(event) => onDrop(event, column.id)}
                style={{
                  background: isDragOver ? "rgba(127,119,221,0.06)" : "var(--color-background-secondary, #F9FAFB)",
                  border: `0.5px solid ${isDragOver ? "#AFA9EC" : "var(--color-border-tertiary, #E5E7EB)"}`,
                  borderRadius: 14,
                  overflow: "hidden",
                  transition: "border-color 0.15s, background 0.15s",
                }}
              >
                <div style={columnHeaderStyle}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: column.color }} />
                    <span style={{ fontWeight: 600, fontSize: 13, color: "var(--color-text-primary, #111827)" }}>
                      {column.label}
                    </span>
                  </div>
                  <span style={countBadgeStyle}>{columnTasks.length}</span>
                </div>

                <div style={{ padding: 10, display: "flex", flexDirection: "column", gap: 8, minHeight: 130 }}>
                  {columnTasks.map((task) => {
                    const priority = getPriorityInfo(task.priority);
                    const overdue = isOverdue(task.deadline) && task.column !== "done";
                    const isDragging = draggedId === task.id;

                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(event) => onDragStart(event, task.id)}
                        onDragEnd={onDragEnd}
                        onClick={() => setActiveDetailTask(task)}
                        style={{
                          background: "var(--color-background-primary, #FFFFFF)",
                          border: "0.5px solid var(--color-border-tertiary, #E5E7EB)",
                          borderRadius: 10,
                          padding: "11px 12px",
                          cursor: "grab",
                          opacity: isDragging ? 0.4 : 1,
                          transition: "opacity 0.15s, transform 0.15s",
                          borderLeft: `3px solid ${priority.color}`,
                        }}
                      >
                        <div style={{ fontWeight: 600, fontSize: 13, color: "var(--color-text-primary, #111827)", marginBottom: 4, lineHeight: 1.4 }}>
                          {task.title}
                        </div>
                        {task.description && (
                          <div style={{ fontSize: 12, color: "var(--color-text-secondary, #6B7280)", marginBottom: 8, lineHeight: 1.5 }}>
                            {task.description}
                          </div>
                        )}

                        <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 8 }}>
                          <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 7px", borderRadius: 6, background: priority.bg, color: priority.color }}>
                            {priority.label}
                          </span>
                          {task.tags.map((tag) => {
                            const tagColor = TAG_COLORS[tag] || { bg: "#F1EFE8", color: "#444441" };
                            return (
                              <span key={tag} style={{ fontSize: 11, padding: "2px 7px", borderRadius: 6, background: tagColor.bg, color: tagColor.color }}>
                                {tag}
                              </span>
                            );
                          })}
                        </div>

                        {task.deadline && (
                          <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: overdue ? "#A32D2D" : "var(--color-text-secondary, #6B7280)" }}>
                            {overdue ? "Overdue · " : "Due "}
                            {formatDate(task.deadline)}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {columnTasks.length === 0 && (
                    <div style={{ textAlign: "center", padding: "20px 0", color: "var(--color-text-tertiary, #9CA3AF)", fontSize: 12 }}>
                      Drop tasks here
                    </div>
                  )}

                  <button onClick={() => openNew(column.id)} style={addTaskButtonStyle}>
                    + Add task
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {activeDetailTask && (
        <>
          <div onClick={() => setActiveDetailTask(null)} style={{ position: "fixed", inset: 0, zIndex: 99 }} />
          <TaskSidebar task={tasks.find((task) => task.id === activeDetailTask.id) || activeDetailTask} onClose={() => setActiveDetailTask(null)} onEdit={openEdit} onDelete={deleteTask} setTasks={setTasks} />
        </>
      )}

      {showModal && (
        <>
          <div onClick={() => setShowModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.3)", zIndex: 200 }} />
          <div style={modalStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <span style={{ fontWeight: 600, fontSize: 16, color: "var(--color-text-primary, #111827)" }}>
                {editTask ? "Edit task" : "New task"}
              </span>
              <button onClick={() => setShowModal(false)} style={closeButtonStyle}>
                ×
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={labelStyle}>Title *</label>
                <input
                  value={form.title}
                  onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="Task title"
                  style={formInputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Description</label>
                <textarea
                  value={form.description}
                  onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                  placeholder="Optional description..."
                  rows={3}
                  style={{ ...formInputStyle, resize: "vertical", fontFamily: "inherit" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={labelStyle}>Column</label>
                  <select value={form.column} onChange={(event) => setForm((current) => ({ ...current, column: event.target.value }))} style={formInputStyle}>
                    {COLUMNS.map((column) => (
                      <option key={column.id} value={column.id}>
                        {column.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Priority</label>
                  <select value={form.priority} onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))} style={formInputStyle}>
                    {PRIORITIES.map((priority) => (
                      <option key={priority.id} value={priority.id}>
                        {priority.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Deadline</label>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(event) => setForm((current) => ({ ...current, deadline: event.target.value }))}
                  style={formInputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Tags</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {ALL_TAGS.map((tag) => {
                    const tagColor = TAG_COLORS[tag] || { bg: "#F1EFE8", color: "#444441" };
                    const selected = form.tags.includes(tag);

                    return (
                      <button
                        key={tag}
                        onClick={() => toggleTag(tag)}
                        style={{
                          padding: "4px 10px",
                          borderRadius: 7,
                          border: `0.5px solid ${selected ? tagColor.color : "var(--color-border-tertiary, #E5E7EB)"}`,
                          background: selected ? tagColor.bg : "transparent",
                          color: selected ? tagColor.color : "var(--color-text-secondary, #6B7280)",
                          fontSize: 12,
                          cursor: "pointer",
                          fontWeight: selected ? 600 : 400,
                        }}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, paddingTop: 4 }}>
                <button onClick={() => setShowModal(false)} style={cancelButtonStyle}>
                  Cancel
                </button>
                <button onClick={saveTask} style={saveButtonStyle}>
                  {editTask ? "Save changes" : "Create task"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function TaskSidebar({ task, onClose, onEdit, onDelete, setTasks }) {
  const priority = getPriorityInfo(task.priority);
  const overdue = isOverdue(task.deadline) && task.column !== "done";
  const columnInfo = COLUMNS.find((column) => column.id === task.column);

  return (
    <div style={sidebarStyle}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--color-text-secondary, #6B7280)", display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: columnInfo?.color }} />
          {columnInfo?.label}
        </span>
        <button onClick={onClose} style={closeButtonStyle}>
          ×
        </button>
      </div>

      <h2 style={{ margin: "0 0 8px", fontSize: 17, fontWeight: 600, color: "var(--color-text-primary, #111827)", lineHeight: 1.4 }}>
        {task.title}
      </h2>

      {task.description && (
        <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--color-text-secondary, #6B7280)", lineHeight: 1.6 }}>
          {task.description}
        </p>
      )}

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
        <span style={{ fontSize: 12, fontWeight: 600, padding: "3px 9px", borderRadius: 7, background: priority.bg, color: priority.color }}>
          {priority.label}
        </span>
        {task.tags.map((tag) => {
          const tagColor = TAG_COLORS[tag] || { bg: "#F1EFE8", color: "#444441" };
          return (
            <span key={tag} style={{ fontSize: 12, padding: "3px 9px", borderRadius: 7, background: tagColor.bg, color: tagColor.color }}>
              {tag}
            </span>
          );
        })}
      </div>

      {task.deadline && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: overdue ? "#A32D2D" : "var(--color-text-secondary, #6B7280)", marginBottom: 20, padding: "8px 10px", borderRadius: 8, background: overdue ? "#FCEBEB" : "var(--color-background-secondary, #F9FAFB)" }}>
          {overdue ? "Overdue · " : "Due "}
          {formatDate(task.deadline)}
        </div>
      )}

      <div style={{ borderTop: "0.5px solid var(--color-border-tertiary, #E5E7EB)", paddingTop: 16, display: "flex", gap: 8 }}>
        <button onClick={() => onEdit(task)} style={editButtonStyle}>
          Edit
        </button>
        <button onClick={() => onDelete(task.id)} style={deleteButtonStyle}>
          Delete
        </button>
      </div>

      <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 6 }}>
        <span style={{ fontSize: 12, color: "var(--color-text-tertiary, #9CA3AF)" }}>Move to column</span>
        {COLUMNS.filter((column) => column.id !== task.column).map((column) => (
          <button
            key={column.id}
            onClick={() => {
              setTasks((prev) => prev.map((item) => (item.id === task.id ? { ...item, column: column.id } : item)));
              onClose();
            }}
            style={moveButtonStyle}
          >
            <div style={{ width: 7, height: 7, borderRadius: "50%", background: column.color }} />
            {column.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const primaryButtonStyle = {
  display: "flex",
  alignItems: "center",
  gap: 6,
  padding: "6px 14px",
  borderRadius: 8,
  border: "none",
  background: "#7F77DD",
  color: "white",
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};

const secondaryButtonStyle = {
  display: "flex",
  alignItems: "center",
  gap: 6,
  padding: "6px 14px",
  borderRadius: 8,
  border: "0.5px solid #7F77DD",
  background: "#EEEDFE",
  color: "#3C3489",
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};

const plainButtonStyle = {
  padding: "7px 12px",
  borderRadius: 8,
  border: "0.5px solid var(--color-border-tertiary, #E5E7EB)",
  background: "transparent",
  color: "var(--color-text-secondary, #6B7280)",
  fontSize: 13,
  cursor: "pointer",
};

const statCardStyle = {
  background: "var(--color-background-primary, #FFFFFF)",
  border: "0.5px solid var(--color-border-tertiary, #E5E7EB)",
  borderRadius: 12,
  padding: "14px 18px",
  display: "flex",
  alignItems: "center",
  gap: 14,
};

const filterBarStyle = {
  background: "var(--color-background-primary, #FFFFFF)",
  border: "0.5px solid var(--color-border-tertiary, #E5E7EB)",
  borderRadius: 12,
  padding: "12px 16px",
  marginBottom: 20,
  display: "flex",
  gap: 12,
  flexWrap: "wrap",
  alignItems: "center",
};

const inputStyle = {
  flex: 1,
  minWidth: 180,
  padding: "7px 12px",
  borderRadius: 8,
  border: "0.5px solid var(--color-border-tertiary, #E5E7EB)",
  background: "var(--color-background-secondary, #F9FAFB)",
  color: "var(--color-text-primary, #111827)",
  fontSize: 13,
};

const selectStyle = {
  padding: "7px 12px",
  borderRadius: 8,
  border: "0.5px solid var(--color-border-tertiary, #E5E7EB)",
  background: "var(--color-background-secondary, #F9FAFB)",
  color: "var(--color-text-primary, #111827)",
  fontSize: 13,
};

const suggestionPanelStyle = {
  background: "#EEEDFE",
  border: "0.5px solid #AFA9EC",
  borderRadius: 12,
  padding: 16,
  marginBottom: 20,
};

const suggestionCardStyle = {
  background: "var(--color-background-primary, #FFFFFF)",
  border: "0.5px solid #AFA9EC",
  borderRadius: 10,
  padding: "12px 14px",
};

const addSuggestionButtonStyle = {
  width: "100%",
  padding: "5px 0",
  borderRadius: 7,
  border: "0.5px solid #7F77DD",
  background: "#EEEDFE",
  color: "#3C3489",
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
};

const columnHeaderStyle = {
  padding: "12px 14px 10px",
  borderBottom: "0.5px solid var(--color-border-tertiary, #E5E7EB)",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
};

const countBadgeStyle = {
  fontSize: 12,
  fontWeight: 600,
  padding: "2px 8px",
  borderRadius: 20,
  background: "var(--color-background-primary, #FFFFFF)",
  color: "var(--color-text-secondary, #6B7280)",
  border: "0.5px solid var(--color-border-tertiary, #E5E7EB)",
};

const addTaskButtonStyle = {
  width: "100%",
  padding: "7px 0",
  borderRadius: 8,
  border: "0.5px dashed var(--color-border-tertiary, #E5E7EB)",
  background: "transparent",
  color: "var(--color-text-tertiary, #9CA3AF)",
  fontSize: 12,
  cursor: "pointer",
  marginTop: 2,
};

const modalStyle = {
  position: "fixed",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: 480,
  background: "var(--color-background-primary, #FFFFFF)",
  borderRadius: 16,
  border: "0.5px solid var(--color-border-tertiary, #E5E7EB)",
  zIndex: 201,
  padding: 28,
  maxHeight: "90vh",
  overflowY: "auto",
};

const labelStyle = {
  fontSize: 12,
  color: "var(--color-text-secondary, #6B7280)",
  display: "block",
  marginBottom: 5,
};

const formInputStyle = {
  width: "100%",
  padding: "8px 12px",
  borderRadius: 8,
  border: "0.5px solid var(--color-border-tertiary, #E5E7EB)",
  background: "var(--color-background-secondary, #F9FAFB)",
  color: "var(--color-text-primary, #111827)",
  fontSize: 14,
  boxSizing: "border-box",
};

const cancelButtonStyle = {
  flex: 1,
  padding: "9px 0",
  borderRadius: 9,
  border: "0.5px solid var(--color-border-tertiary, #E5E7EB)",
  background: "transparent",
  color: "var(--color-text-secondary, #6B7280)",
  fontSize: 14,
  cursor: "pointer",
};

const saveButtonStyle = {
  flex: 1,
  padding: "9px 0",
  borderRadius: 9,
  border: "none",
  background: "#7F77DD",
  color: "white",
  fontSize: 14,
  fontWeight: 600,
  cursor: "pointer",
};

const closeButtonStyle = {
  background: "none",
  border: "none",
  cursor: "pointer",
  color: "var(--color-text-secondary, #6B7280)",
  fontSize: 20,
  lineHeight: 1,
};

const sidebarStyle = {
  position: "fixed",
  top: 0,
  right: 0,
  width: 340,
  height: "100vh",
  background: "var(--color-background-primary, #FFFFFF)",
  borderLeft: "0.5px solid var(--color-border-tertiary, #E5E7EB)",
  boxShadow: "-4px 0 24px rgba(0,0,0,0.06)",
  zIndex: 100,
  overflowY: "auto",
  padding: 24,
};

const editButtonStyle = {
  flex: 1,
  padding: "8px 0",
  borderRadius: 8,
  border: "0.5px solid var(--color-border-tertiary, #E5E7EB)",
  background: "transparent",
  color: "var(--color-text-primary, #111827)",
  fontSize: 13,
  cursor: "pointer",
  fontWeight: 600,
};

const deleteButtonStyle = {
  flex: 1,
  padding: "8px 0",
  borderRadius: 8,
  border: "0.5px solid #F09595",
  background: "#FCEBEB",
  color: "#791F1F",
  fontSize: 13,
  cursor: "pointer",
  fontWeight: 600,
};

const moveButtonStyle = {
  padding: "7px 12px",
  borderRadius: 8,
  border: "0.5px solid var(--color-border-tertiary, #E5E7EB)",
  background: "var(--color-background-secondary, #F9FAFB)",
  color: "var(--color-text-secondary, #6B7280)",
  fontSize: 12,
  cursor: "pointer",
  textAlign: "left",
  display: "flex",
  alignItems: "center",
  gap: 8,
};
