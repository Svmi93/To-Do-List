'use strict';

(() => {
    // ========================================================================
    // Constants & Configuration
    // ========================================================================
    const STORAGE_KEY = 'taskflow-tasks-v2';
    const LEGACY_STORAGE_KEY = 'minimal-todo-tasks-v1';
    const THEME_KEY = 'color-scheme';
    const VIEW_KEY = 'taskflow-view';
    const POMO_STORAGE_KEY = 'taskflow-pomodoro-v1';
    const BASE_TITLE = 'TaskFlow — Gestionnaire de tâches';
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const MAX_HISTORY = 40;

    const VALID_STATUSES = new Set(['todo', 'in_progress', 'done']);
    const VALID_PRIORITIES = new Set(['low', 'medium', 'high']);
    const VALID_CATEGORIES = new Set(['perso', 'travail', 'cours', 'projet', 'autre']);

    const PRIORITY_RANK = { high: 3, medium: 2, low: 1 };
    const PRIORITY_LABELS = { high: 'Haute', medium: 'Moyenne', low: 'Basse' };
    const STATUS_LABELS = { todo: 'À faire', in_progress: 'En cours', done: 'Terminé' };
    const CATEGORY_LABELS = {
        perso: 'Perso',
        travail: 'Travail',
        cours: 'Cours',
        projet: 'Projet',
        autre: 'Autre',
    };

    const POMO_MODES = {
        focus: { seconds: 25 * 60, label: 'Session focus' },
        short: { seconds: 5 * 60, label: 'Pause courte' },
        long: { seconds: 15 * 60, label: 'Pause longue' },
    };
    const RING_CIRCUMFERENCE = 2 * Math.PI * 80;

    // ========================================================================
    // DOM References
    // ========================================================================
    const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
    const currentDateEl = document.getElementById('currentDate');
    const themeToggleBtn = document.getElementById('themeToggle');
    const undoBtn = document.getElementById('undoBtn');
    const redoBtn = document.getElementById('redoBtn');
    const pomodoroOpenBtn = document.getElementById('pomodoroOpenBtn');
    const pomodoroBadge = document.getElementById('pomodoroBadge');
    const dataOpenBtn = document.getElementById('dataOpenBtn');
    const shortcutsOpenBtn = document.getElementById('shortcutsOpenBtn');

    // Stats & progress
    const statTotal = document.getElementById('statTotal');
    const statInProgress = document.getElementById('statInProgress');
    const statDone = document.getElementById('statDone');
    const statOverdue = document.getElementById('statOverdue');
    const statOverdueCard = document.getElementById('statOverdueCard');
    const progressSection = document.getElementById('progressSection');
    const progressText = document.getElementById('progressText');
    const progressPercent = document.getElementById('progressPercent');
    const progressBar = document.getElementById('progressBar');

    // Composer
    const taskForm = document.getElementById('taskForm');
    const taskInput = document.getElementById('taskInput');
    const taskPriority = document.getElementById('taskPriority');
    const taskCategory = document.getElementById('taskCategory');
    const taskStatus = document.getElementById('taskStatus');
    const taskDueDate = document.getElementById('taskDueDate');
    const formError = document.getElementById('formError');

    // Search, filters, sort & views
    const searchInput = document.getElementById('searchInput');
    const sortSelect = document.getElementById('sortSelect');
    const viewButtons = Array.from(document.querySelectorAll('[data-view-btn]'));
    const statusFilterButtons = Array.from(document.querySelectorAll('#statusFilters .filter-btn'));
    const filterPriority = document.getElementById('filterPriority');
    const filterCategory = document.getElementById('filterCategory');
    const resetFiltersBtn = document.getElementById('resetFiltersBtn');
    const clearCompletedBtn = document.getElementById('clearCompletedBtn');

    // List & Kanban views
    const listView = document.getElementById('listView');
    const kanbanView = document.getElementById('kanbanView');
    const taskList = document.getElementById('taskList');
    const emptyState = document.getElementById('emptyState');
    const emptyTitle = document.getElementById('emptyTitle');
    const emptySubtitle = document.getElementById('emptySubtitle');
    const loadSampleBtn = document.getElementById('loadSampleBtn');
    const kanbanColumns = Array.from(document.querySelectorAll('.kanban-column'));
    const kanbanQuickAddButtons = Array.from(document.querySelectorAll('[data-quick-status]'));

    // Modals
    const taskModal = document.getElementById('taskModal');
    const editTaskForm = document.getElementById('editTaskForm');
    const editTitle = document.getElementById('editTitle');
    const editTitleError = document.getElementById('editTitleError');
    const editDescription = document.getElementById('editDescription');
    const editStatus = document.getElementById('editStatus');
    const editPriority = document.getElementById('editPriority');
    const editCategory = document.getElementById('editCategory');
    const editDueDate = document.getElementById('editDueDate');
    const editPinned = document.getElementById('editPinned');
    const newSubtaskInput = document.getElementById('newSubtaskInput');
    const addSubtaskBtn = document.getElementById('addSubtaskBtn');
    const modalSubtaskList = document.getElementById('modalSubtaskList');
    const modalSubtaskCount = document.getElementById('modalSubtaskCount');
    const modalDeleteTaskBtn = document.getElementById('modalDeleteTaskBtn');

    const pomodoroModal = document.getElementById('pomodoroModal');
    const pomodoroModeButtons = Array.from(document.querySelectorAll('[data-pomo-mode]'));
    const pomodoroDisplay = document.getElementById('pomodoroDisplay');
    const pomodoroModeLabel = document.getElementById('pomodoroModeLabel');
    const pomodoroRingProgress = document.getElementById('pomodoroRingProgress');
    const pomodoroTaskSelect = document.getElementById('pomodoroTaskSelect');
    const pomodoroStartBtn = document.getElementById('pomodoroStartBtn');
    const pomodoroResetBtn = document.getElementById('pomodoroResetBtn');
    const pomodoroSoundBtn = document.getElementById('pomodoroSoundBtn');
    const pomodoroSessionCount = document.getElementById('pomodoroSessionCount');

    const dataModal = document.getElementById('dataModal');
    const exportJsonBtn = document.getElementById('exportJsonBtn');
    const exportCsvBtn = document.getElementById('exportCsvBtn');
    const importJsonBtn = document.getElementById('importJsonBtn');
    const importFileInput = document.getElementById('importFileInput');
    const importFeedback = document.getElementById('importFeedback');
    const modalLoadSampleBtn = document.getElementById('modalLoadSampleBtn');
    const resetAllBtn = document.getElementById('resetAllBtn');

    const shortcutsModal = document.getElementById('shortcutsModal');

    // Notifications
    const toastRegion = document.getElementById('toastRegion');
    const liveAnnouncer = document.getElementById('liveAnnouncer');

    // ========================================================================
    // Application State
    // ========================================================================
    let tasks = loadTasks();
    let undoStack = [];
    let redoStack = [];
    let currentView = loadView();
    let statusFilter = 'all';
    let priorityFilter = 'all';
    let categoryFilter = 'all';
    let searchQuery = '';
    let sortBy = 'manual';

    let expandedSubtasks = new Set();
    let lastAddedId = null;
    let draggedTaskId = null;

    // Modal editing state
    let modalTaskId = null;
    let modalSubtasksDraft = [];

    // Reset two-step confirmation
    let resetConfirmTimer = null;
    let resetArmed = false;

    // Live announcer debounce
    let announceTimeout = null;

    // Pomodoro state
    const pomoState = {
        mode: 'focus',
        remainingSeconds: POMO_MODES.focus.seconds,
        running: false,
        endTime: null,
        intervalId: null,
        taskId: '',
        soundEnabled: true,
        sessionsToday: loadTodayPomoSessions(),
    };

    // ========================================================================
    // Date & String Utilities
    // ========================================================================
    function getTodayIso() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function addDaysIso(offsetDays) {
        const d = new Date();
        d.setDate(d.getDate() + offsetDays);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function isValidIsoDate(value) {
        return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
    }

    function isTaskOverdue(task) {
        if (task.status === 'done' || !isValidIsoDate(task.dueDate)) return false;
        return task.dueDate < getTodayIso();
    }

    function formatDueDateBadge(task) {
        if (!isValidIsoDate(task.dueDate)) return null;
        const today = getTodayIso();
        const tomorrow = addDaysIso(1);

        const [y, m, d] = task.dueDate.split('-').map(Number);
        const dateObj = new Date(y, m - 1, d);
        const shortFormatted = new Intl.DateTimeFormat('fr-FR', {
            day: 'numeric',
            month: 'short',
        }).format(dateObj);

        if (task.status !== 'done' && task.dueDate < today) {
            return { text: `En retard · ${shortFormatted}`, variant: 'overdue' };
        }
        if (task.dueDate === today) {
            return { text: "Aujourd'hui", variant: task.status === 'done' ? 'normal' : 'today' };
        }
        if (task.dueDate === tomorrow) {
            return { text: 'Demain', variant: 'normal' };
        }
        return { text: shortFormatted, variant: 'normal' };
    }

    function normalizeSearch(str) {
        return str
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    }

    function generateId(prefix = 'task') {
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
            return crypto.randomUUID();
        }
        return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    }

    function cloneTasks(list) {
        return list.map((task) => ({
            ...task,
            subtasks: task.subtasks.map((sub) => ({ ...sub })),
        }));
    }

    // ========================================================================
    // Normalization & Persistence
    // ========================================================================
    function normalizeSubtask(raw) {
        if (!raw || typeof raw !== 'object') return null;
        const text = typeof raw.text === 'string' ? raw.text.trim().slice(0, 160) : '';
        if (!text) return null;
        return {
            id: typeof raw.id === 'string' && raw.id ? raw.id : generateId('sub'),
            text,
            done: Boolean(raw.done),
        };
    }

    function normalizeTask(raw, fallbackOrder = 0) {
        if (!raw || typeof raw !== 'object') return null;
        const text = typeof raw.text === 'string' ? raw.text.trim().slice(0, 200) : '';
        if (!text) return null;

        let status = 'todo';
        if (VALID_STATUSES.has(raw.status)) {
            status = raw.status;
        } else if (typeof raw.completed === 'boolean') {
            status = raw.completed ? 'done' : 'todo';
        }

        const subtasks = Array.isArray(raw.subtasks)
            ? raw.subtasks.map(normalizeSubtask).filter(Boolean)
            : [];

        return {
            id: typeof raw.id === 'string' && raw.id ? raw.id : generateId('task'),
            text,
            description:
                typeof raw.description === 'string'
                    ? raw.description.trim().slice(0, 1000)
                    : '',
            status,
            priority: VALID_PRIORITIES.has(raw.priority) ? raw.priority : 'medium',
            category: VALID_CATEGORIES.has(raw.category) ? raw.category : 'projet',
            dueDate: isValidIsoDate(raw.dueDate) ? raw.dueDate : '',
            pinned: Boolean(raw.pinned),
            subtasks,
            order: typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : fallbackOrder,
            createdAt:
                typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)
                    ? raw.createdAt
                    : Date.now(),
        };
    }

    function loadTasks() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            return parsed.map((item, idx) => normalizeTask(item, idx)).filter(Boolean);
        } catch {
            return [];
        }
    }

    function saveTasks() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        } catch {
            // Keep running in memory if storage quota is exceeded.
        }
    }

    function loadView() {
        try {
            const saved = localStorage.getItem(VIEW_KEY);
            return saved === 'kanban' ? 'kanban' : 'list';
        } catch {
            return 'list';
        }
    }

    function saveView(view) {
        try {
            localStorage.setItem(VIEW_KEY, view);
        } catch {
            // Ignore storage errors.
        }
    }

    function loadTodayPomoSessions() {
        try {
            const raw = localStorage.getItem(POMO_STORAGE_KEY);
            if (!raw) return 0;
            const data = JSON.parse(raw);
            if (data && data.date === getTodayIso() && typeof data.count === 'number') {
                return Math.max(0, Math.floor(data.count));
            }
            return 0;
        } catch {
            return 0;
        }
    }

    function saveTodayPomoSessions(count) {
        try {
            localStorage.setItem(
                POMO_STORAGE_KEY,
                JSON.stringify({ date: getTodayIso(), count })
            );
        } catch {
            // Ignore storage errors.
        }
    }

    // ========================================================================
    // Undo / Redo History Engine
    // ========================================================================
    function pushHistorySnapshot() {
        undoStack.push(cloneTasks(tasks));
        if (undoStack.length > MAX_HISTORY) {
            undoStack.shift();
        }
        redoStack = [];
    }

    function commitMutation(mutator, options = {}) {
        pushHistorySnapshot();
        mutator();
        reindexOrders();
        saveTasks();
        render();

        if (options.announceText) {
            announce(options.announceText);
        }
        if (options.toastMessage) {
            showToast(options.toastMessage, { undoable: Boolean(options.undoable) });
        }
    }

    function reindexOrders() {
        tasks.forEach((task, index) => {
            task.order = index;
        });
    }

    function undo() {
        if (undoStack.length === 0) return;
        redoStack.push(cloneTasks(tasks));
        tasks = undoStack.pop();
        saveTasks();
        render();
        announce('Action annulée.');
        showToast('Action annulée');
    }

    function redo() {
        if (redoStack.length === 0) return;
        undoStack.push(cloneTasks(tasks));
        tasks = redoStack.pop();
        saveTasks();
        render();
        announce('Action rétablie.');
        showToast('Action rétablie');
    }

    // ========================================================================
    // Theme Toggle (Two-state system-aware override)
    // ========================================================================
    const darkSchemeMedia = window.matchMedia('(prefers-color-scheme: dark)');

    function getStoredTheme() {
        try {
            const value = localStorage.getItem(THEME_KEY);
            return value === 'light' || value === 'dark' ? value : null;
        } catch {
            return null;
        }
    }

    function setStoredTheme(value) {
        try {
            if (value === 'light' || value === 'dark') {
                localStorage.setItem(THEME_KEY, value);
            } else {
                localStorage.removeItem(THEME_KEY);
            }
        } catch {
            // Apply theme even if persistence fails.
        }
    }

    function applyThemeMeta(storedTheme) {
        if (colorSchemeMeta) {
            colorSchemeMeta.content = storedTheme ?? 'light dark';
        }
    }

    function toggleTheme() {
        const systemScheme = darkSchemeMedia.matches ? 'dark' : 'light';
        const storedScheme = getStoredTheme();
        const renderedScheme = storedScheme ?? systemScheme;
        const targetScheme = renderedScheme === 'dark' ? 'light' : 'dark';

        if (targetScheme !== systemScheme) {
            setStoredTheme(targetScheme);
            applyThemeMeta(targetScheme);
        } else {
            setStoredTheme(null);
            applyThemeMeta(null);
        }

        announce(targetScheme === 'dark' ? 'Thème sombre activé.' : 'Thème clair activé.');
    }

    window.addEventListener('storage', (event) => {
        if (event.key === THEME_KEY) {
            applyThemeMeta(getStoredTheme());
        } else if (event.key === STORAGE_KEY) {
            tasks = loadTasks();
            render();
        }
    });

    // ========================================================================
    // Accessibility Announcements & Accessible Toasts
    // ========================================================================
    function announce(message) {
        if (typeof document.ariaNotify === 'function') {
            try {
                document.ariaNotify(message);
                return;
            } catch {
                // Fall back to live region.
            }
        }
        if (!liveAnnouncer) return;
        clearTimeout(announceTimeout);
        liveAnnouncer.textContent = '';
        announceTimeout = setTimeout(() => {
            liveAnnouncer.textContent = message;
        }, 40);
    }

    function isAnyModalOpen() {
        return Boolean(document.querySelector('dialog[open]'));
    }

    function showToast(message, options = {}) {
        // Never surface background toasts while a modal dialog is open
        if (!toastRegion || isAnyModalOpen()) return;

        // Keep at most 1 toast visible to avoid visual clutter
        toastRegion.replaceChildren();

        const toast = document.createElement('div');
        toast.className = 'toast';
        const supportsPopover = Object.hasOwn(HTMLElement.prototype, 'popover');
        if (supportsPopover) {
            toast.setAttribute('popover', 'manual');
        }

        const textSpan = document.createElement('span');
        textSpan.textContent = message;

        const actions = document.createElement('div');
        actions.className = 'toast-actions';

        let dismissTimer = null;
        let dismissed = false;

        const dismiss = () => {
            if (dismissed) return;
            dismissed = true;
            clearTimeout(dismissTimer);
            if (supportsPopover && toast.matches(':popover-open')) {
                try {
                    toast.hidePopover();
                } catch {
                    // Ignore if already hidden.
                }
            }
            toast.remove();
        };

        if (options.undoable && undoStack.length > 0) {
            const undoActionBtn = document.createElement('button');
            undoActionBtn.type = 'button';
            undoActionBtn.className = 'toast-btn';
            undoActionBtn.textContent = 'Annuler';
            undoActionBtn.addEventListener('click', () => {
                dismiss();
                undo();
            });
            actions.appendChild(undoActionBtn);
        }

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'toast-btn';
        closeBtn.setAttribute('aria-label', 'Fermer la notification');
        closeBtn.textContent = '×';
        closeBtn.addEventListener('click', dismiss);
        actions.appendChild(closeBtn);

        toast.append(textSpan, actions);
        toastRegion.appendChild(toast);

        if (supportsPopover) {
            try {
                toast.showPopover();
            } catch {
                // Fallback to normal positioning.
            }
        }

        const startTimer = () => {
            clearTimeout(dismissTimer);
            dismissTimer = setTimeout(() => {
                if (!toast.contains(document.activeElement)) {
                    dismiss();
                }
            }, options.undoable ? 5000 : 3200);
        };

        toast.addEventListener('mouseenter', () => clearTimeout(dismissTimer));
        toast.addEventListener('mouseleave', startTimer);
        toast.addEventListener('focusin', () => clearTimeout(dismissTimer));
        toast.addEventListener('focusout', () => {
            setTimeout(() => {
                if (!toast.contains(document.activeElement)) {
                    startTimer();
                }
            }, 0);
        });

        startTimer();
    }

    // ========================================================================
    // SVG Icon Builders (100% Safe DOM creation, zero innerHTML)
    // ========================================================================
    function createSvgIcon(paths, options = {}) {
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', options.fill ?? 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', String(options.strokeWidth ?? 1.8));
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');

        for (const d of paths) {
            const path = document.createElementNS(SVG_NS, 'path');
            path.setAttribute('d', d);
            svg.appendChild(path);
        }
        return svg;
    }

    const icons = {
        grip: () =>
            createSvgIcon([
                'M9 5h.01', 'M9 12h.01', 'M9 19h.01',
                'M15 5h.01', 'M15 12h.01', 'M15 19h.01',
            ], { strokeWidth: 2.5 }),
        pin: (filled = false) =>
            createSvgIcon(
                ['M12 17v5', 'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6a1 1 0 0 1 1-1h1V3H7v2h1a1 1 0 0 1 1 1z'],
                { fill: filled ? 'currentColor' : 'none' }
            ),
        timer: () =>
            createSvgIcon([
                'M12 9v4l2.5 1.5',
                'M9 2h6',
                'M12 2v3',
                'M12 21a8 8 0 1 0 0-16a8 8 0 0 0 0 16z',
            ]),
        edit: () =>
            createSvgIcon([
                'M12 20h9',
                'M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z',
            ]),
        trash: () =>
            createSvgIcon([
                'M3 6h18',
                'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6',
                'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
            ]),
        checklist: () =>
            createSvgIcon([
                'M9 11l3 3L22 4',
                'M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
            ]),
        arrowLeft: () => createSvgIcon(['M15 18l-6-6 6-6']),
        arrowRight: () => createSvgIcon(['M9 18l6-6-6-6']),
    };

    // ========================================================================
    // Native <dialog> Light-Dismiss Fallback (for Safari & older browsers)
    // ========================================================================
    function setupDialogs() {
        const dialogs = Array.from(document.querySelectorAll('dialog.modal'));

        for (const dialog of dialogs) {
            dialog.querySelectorAll('[data-close-modal]').forEach((btn) => {
                btn.addEventListener('click', () => dialog.close());
            });

            if (!('closedBy' in HTMLDialogElement.prototype)) {
                dialog.addEventListener('click', (event) => {
                    if (event.target !== dialog) return;
                    const rect = dialog.getBoundingClientRect();
                    const inside =
                        rect.top <= event.clientY &&
                        event.clientY <= rect.top + rect.height &&
                        rect.left <= event.clientX &&
                        event.clientX <= rect.left + rect.width;
                    if (!inside) {
                        dialog.close();
                    }
                });
            }
        }
    }

    // ========================================================================
    // Task CRUD & Actions
    // ========================================================================
    function showFormError(message) {
        formError.textContent = message;
        formError.hidden = false;
        taskInput.setAttribute('aria-invalid', 'true');
    }

    function clearFormError() {
        if (!formError.hidden) {
            formError.textContent = '';
            formError.hidden = true;
            taskInput.removeAttribute('aria-invalid');
        }
    }

    function addTaskFromComposer() {
        const text = taskInput.value.trim();
        if (!text) {
            showFormError('Veuillez saisir un titre avant de créer la tâche.');
            taskInput.focus();
            return;
        }
        clearFormError();

        const newTask = {
            id: generateId('task'),
            text,
            description: '',
            status: VALID_STATUSES.has(taskStatus.value) ? taskStatus.value : 'todo',
            priority: VALID_PRIORITIES.has(taskPriority.value) ? taskPriority.value : 'medium',
            category: VALID_CATEGORIES.has(taskCategory.value) ? taskCategory.value : 'projet',
            dueDate: isValidIsoDate(taskDueDate.value) ? taskDueDate.value : '',
            pinned: false,
            subtasks: [],
            order: 0,
            createdAt: Date.now(),
        };

        lastAddedId = newTask.id;

        if (statusFilter === 'done' || statusFilter === 'overdue') {
            statusFilter = 'all';
        }

        commitMutation(
            () => {
                tasks.unshift(newTask);
            },
            { announceText: `Tâche ajoutée : ${text}` }
        );

        taskInput.value = '';
        taskDueDate.value = '';
        lastAddedId = null;
    }

    function toggleTaskDone(id) {
        const task = tasks.find((item) => item.id === id);
        if (!task) return;
        const nextStatus = task.status === 'done' ? 'todo' : 'done';

        commitMutation(
            () => {
                task.status = nextStatus;
            },
            {
                announceText:
                    nextStatus === 'done'
                        ? `Tâche terminée : ${task.text}`
                        : `Tâche remise à faire : ${task.text}`,
            }
        );
    }

    function setTaskStatus(id, nextStatus) {
        if (!VALID_STATUSES.has(nextStatus)) return;
        const task = tasks.find((item) => item.id === id);
        if (!task || task.status === nextStatus) return;

        commitMutation(
            () => {
                task.status = nextStatus;
            },
            {
                announceText: `${task.text} déplacée dans ${STATUS_LABELS[nextStatus]}.`,
            }
        );
    }

    function toggleTaskPin(id) {
        const task = tasks.find((item) => item.id === id);
        if (!task) return;
        const nextPinned = !task.pinned;

        commitMutation(
            () => {
                task.pinned = nextPinned;
            },
            {
                announceText: nextPinned
                    ? `Tâche épinglée : ${task.text}`
                    : `Tâche désépinglée : ${task.text}`,
            }
        );
    }

    function toggleInlineSubtask(taskId, subtaskId) {
        const task = tasks.find((item) => item.id === taskId);
        if (!task) return;
        const sub = task.subtasks.find((s) => s.id === subtaskId);
        if (!sub) return;

        commitMutation(
            () => {
                sub.done = !sub.done;
            },
            {
                announceText: sub.done
                    ? `Sous-tâche terminée : ${sub.text}`
                    : `Sous-tâche réouverte : ${sub.text}`,
            }
        );
    }

    function deleteTask(id) {
        const task = tasks.find((item) => item.id === id);
        if (!task) return;

        commitMutation(
            () => {
                tasks = tasks.filter((item) => item.id !== id);
                expandedSubtasks.delete(id);
                if (pomoState.taskId === id) {
                    pomoState.taskId = '';
                }
            },
            {
                announceText: `Tâche supprimée : ${task.text}`,
                toastMessage: 'Tâche supprimée',
                undoable: true,
            }
        );
    }

    function clearCompletedTasks() {
        const completedCount = tasks.filter((item) => item.status === 'done').length;
        if (completedCount === 0) return;

        commitMutation(
            () => {
                tasks = tasks.filter((item) => item.status !== 'done');
            },
            {
                announceText:
                    completedCount > 1
                        ? `${completedCount} tâches terminées supprimées.`
                        : '1 tâche terminée supprimée.',
                toastMessage:
                    completedCount > 1
                        ? `${completedCount} tâches terminées supprimées`
                        : '1 tâche terminée supprimée',
                undoable: true,
            }
        );
    }

    function reorderTasks(draggedId, targetId, targetStatus = null) {
        if (!draggedId || draggedId === targetId) return;
        const fromIndex = tasks.findIndex((t) => t.id === draggedId);
        if (fromIndex === -1) return;

        commitMutation(
            () => {
                const [moved] = tasks.splice(fromIndex, 1);
                if (targetStatus && VALID_STATUSES.has(targetStatus)) {
                    moved.status = targetStatus;
                }

                if (targetId) {
                    const toIndex = tasks.findIndex((t) => t.id === targetId);
                    if (toIndex !== -1) {
                        tasks.splice(toIndex, 0, moved);
                    } else {
                        tasks.push(moved);
                    }
                } else {
                    tasks.push(moved);
                }

                if (sortBy !== 'manual') {
                    sortBy = 'manual';
                    sortSelect.value = 'manual';
                }
            },
            { announceText: 'Ordre des tâches mis à jour.' }
        );
    }

    function moveTaskByKeyboard(taskId, direction) {
        const visible = getVisibleTasks();
        const visibleIdx = visible.findIndex((t) => t.id === taskId);
        const swapIdx = visibleIdx + direction;
        if (visibleIdx === -1 || swapIdx < 0 || swapIdx >= visible.length) return;

        const targetTask = visible[swapIdx];
        const fromIdx = tasks.findIndex((t) => t.id === taskId);
        const toIdx = tasks.findIndex((t) => t.id === targetTask.id);
        if (fromIdx === -1 || toIdx === -1) return;

        commitMutation(
            () => {
                const [moved] = tasks.splice(fromIdx, 1);
                tasks.splice(toIdx, 0, moved);
                if (sortBy !== 'manual') {
                    sortBy = 'manual';
                    sortSelect.value = 'manual';
                }
            },
            { announceText: 'Position de la tâche modifiée.' }
        );

        const selector = `.task-item[data-id="${CSS.escape(taskId)}"] .task-checkbox`;
        const checkbox = taskList.querySelector(selector);
        if (checkbox) checkbox.focus();
    }

    // ========================================================================
    // Filtering & Sorting Pipeline
    // ========================================================================
    function getFilteredBaseTasks(ignoreStatusFilter = false) {
        const normalizedQuery = normalizeSearch(searchQuery.trim());

        return tasks.filter((task) => {
            if (!ignoreStatusFilter) {
                if (statusFilter === 'overdue') {
                    if (!isTaskOverdue(task)) return false;
                } else if (statusFilter !== 'all' && task.status !== statusFilter) {
                    return false;
                }
            }

            if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
                return false;
            }

            if (categoryFilter !== 'all' && task.category !== categoryFilter) {
                return false;
            }

            if (normalizedQuery) {
                const haystack = normalizeSearch(
                    [
                        task.text,
                        task.description,
                        CATEGORY_LABELS[task.category] ?? '',
                        ...task.subtasks.map((s) => s.text),
                    ].join(' ')
                );
                if (!haystack.includes(normalizedQuery)) return false;
            }

            return true;
        });
    }

    function sortTasks(list) {
        const sorted = [...list];
        sorted.sort((a, b) => {
            // Pinned tasks always stay at the top
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;

            if (sortBy === 'priority') {
                const diff = (PRIORITY_RANK[b.priority] ?? 0) - (PRIORITY_RANK[a.priority] ?? 0);
                if (diff !== 0) return diff;
            } else if (sortBy === 'dueDate') {
                const aDate = a.dueDate || '9999-12-31';
                const bDate = b.dueDate || '9999-12-31';
                if (aDate !== bDate) return aDate.localeCompare(bDate);
            } else if (sortBy === 'newest') {
                if (b.createdAt !== a.createdAt) return b.createdAt - a.createdAt;
            } else if (sortBy === 'alpha') {
                const diff = a.text.localeCompare(b.text, 'fr', { sensitivity: 'base' });
                if (diff !== 0) return diff;
            }

            return a.order - b.order;
        });
        return sorted;
    }

    function getVisibleTasks(ignoreStatusFilter = false) {
        return sortTasks(getFilteredBaseTasks(ignoreStatusFilter));
    }

    function hasActiveFilters() {
        return (
            statusFilter !== 'all' ||
            priorityFilter !== 'all' ||
            categoryFilter !== 'all' ||
            searchQuery.trim() !== ''
        );
    }

    function resetAllFilters() {
        statusFilter = 'all';
        priorityFilter = 'all';
        categoryFilter = 'all';
        searchQuery = '';
        searchInput.value = '';
        filterPriority.value = 'all';
        filterCategory.value = 'all';
        render();
    }

    // ========================================================================
    // Rendering: Shared Metadata Chips & Task Cards
    // ========================================================================
    function createMetadataChips(task, options = {}) {
        const meta = document.createElement('div');
        meta.className = 'task-meta';

        // Priority badge
        const prioBadge = document.createElement('span');
        prioBadge.className = `badge badge-priority-${task.priority}`;
        const dot = document.createElement('span');
        dot.className = 'badge-dot';
        dot.setAttribute('aria-hidden', 'true');
        prioBadge.append(dot, document.createTextNode(PRIORITY_LABELS[task.priority]));
        meta.appendChild(prioBadge);

        // Category badge
        const catBadge = document.createElement('span');
        catBadge.className = 'badge badge-category';
        catBadge.textContent = CATEGORY_LABELS[task.category] ?? task.category;
        meta.appendChild(catBadge);

        // Status pill in List view when in_progress
        if (options.showProgressStatus && task.status === 'in_progress') {
            const stBadge = document.createElement('span');
            stBadge.className = 'badge badge-status-progress';
            stBadge.textContent = 'En cours';
            meta.appendChild(stBadge);
        }

        // Due date badge
        const dueInfo = formatDueDateBadge(task);
        if (dueInfo) {
            const dueBadge = document.createElement('span');
            dueBadge.className =
                dueInfo.variant === 'overdue'
                    ? 'badge badge-due-overdue'
                    : dueInfo.variant === 'today'
                        ? 'badge badge-due-today'
                        : 'badge badge-due';
            dueBadge.textContent = dueInfo.text;
            meta.appendChild(dueBadge);
        }

        // Subtasks chip
        if (task.subtasks.length > 0) {
            const doneCount = task.subtasks.filter((s) => s.done).length;
            const totalCount = task.subtasks.length;
            const labelText = `${doneCount}/${totalCount}`;

            if (options.allowSubtaskExpand) {
                const isExpanded = expandedSubtasks.has(task.id);
                const subBtn = document.createElement('button');
                subBtn.type = 'button';
                subBtn.className = 'badge badge-subtasks';
                subBtn.setAttribute('aria-expanded', String(isExpanded));
                subBtn.setAttribute(
                    'aria-label',
                    `${doneCount} sur ${totalCount} sous-tâches terminées, afficher les étapes`
                );
                subBtn.append(icons.checklist(), document.createTextNode(labelText));
                subBtn.addEventListener('click', () => {
                    if (expandedSubtasks.has(task.id)) {
                        expandedSubtasks.delete(task.id);
                    } else {
                        expandedSubtasks.add(task.id);
                    }
                    render();
                });
                meta.appendChild(subBtn);
            } else {
                const subPill = document.createElement('span');
                subPill.className = 'badge badge-category';
                subPill.append(icons.checklist(), document.createTextNode(labelText));
                meta.appendChild(subPill);
            }
        }

        return meta;
    }

    function createActionButtons(task) {
        const actions = document.createElement('div');
        actions.className = 'task-actions';

        // Pin button
        const pinBtn = document.createElement('button');
        pinBtn.type = 'button';
        pinBtn.className = task.pinned ? 'action-btn is-active' : 'action-btn';
        pinBtn.setAttribute('aria-pressed', String(task.pinned));
        pinBtn.setAttribute(
            'aria-label',
            task.pinned ? `Désépingler « ${task.text} »` : `Épingler « ${task.text} »`
        );
        pinBtn.appendChild(icons.pin(task.pinned));
        pinBtn.addEventListener('click', () => toggleTaskPin(task.id));

        // Pomodoro focus button (for non-done tasks)
        if (task.status !== 'done') {
            const pomoBtn = document.createElement('button');
            pomoBtn.type = 'button';
            pomoBtn.className = 'action-btn';
            pomoBtn.setAttribute('aria-label', `Lancer un Pomodoro sur « ${task.text} »`);
            pomoBtn.appendChild(icons.timer());
            pomoBtn.addEventListener('click', () => openPomodoroModal(task.id));
            actions.appendChild(pomoBtn);
        }

        // Edit details button
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'action-btn';
        editBtn.setAttribute('aria-label', `Modifier « ${task.text} »`);
        editBtn.appendChild(icons.edit());
        editBtn.addEventListener('click', () => openTaskModal(task.id));

        // Delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'action-btn action-delete';
        deleteBtn.setAttribute('aria-label', `Supprimer « ${task.text} »`);
        deleteBtn.appendChild(icons.trash());
        deleteBtn.addEventListener('click', () => deleteTask(task.id));

        actions.prepend(pinBtn);
        actions.append(editBtn, deleteBtn);
        return actions;
    }

    function createListTaskItem(task) {
        const li = document.createElement('li');
        li.className = 'task-item';
        li.dataset.id = task.id;
        li.draggable = true;

        if (task.status === 'done') li.classList.add('is-completed');
        if (task.id === lastAddedId) li.classList.add('is-entering');

        // Drag & Drop handlers
        li.addEventListener('dragstart', (e) => {
            draggedTaskId = task.id;
            li.classList.add('is-dragging');
            if (e.dataTransfer) {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', task.id);
            }
        });

        li.addEventListener('dragend', () => {
            draggedTaskId = null;
            li.classList.remove('is-dragging');
            taskList.querySelectorAll('.is-drag-over').forEach((el) => el.classList.remove('is-drag-over'));
        });

        li.addEventListener('dragover', (e) => {
            if (!draggedTaskId || draggedTaskId === task.id) return;
            e.preventDefault();
            li.classList.add('is-drag-over');
        });

        li.addEventListener('dragleave', () => {
            li.classList.remove('is-drag-over');
        });

        li.addEventListener('drop', (e) => {
            e.preventDefault();
            li.classList.remove('is-drag-over');
            if (draggedTaskId && draggedTaskId !== task.id) {
                reorderTasks(draggedTaskId, task.id);
            }
        });

        // Keyboard reorder (Alt + ArrowUp / ArrowDown)
        li.addEventListener('keydown', (e) => {
            if (!e.altKey) return;
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                moveTaskByKeyboard(task.id, -1);
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                moveTaskByKeyboard(task.id, 1);
            }
        });

        const mainRow = document.createElement('div');
        mainRow.className = 'task-main-row';

        // Drag handle
        const handle = document.createElement('span');
        handle.className = 'drag-handle';
        handle.setAttribute('aria-hidden', 'true');
        handle.appendChild(icons.grip());

        // Checkbox
        const checkboxId = `list-check-${task.id}`;
        const textId = `list-text-${task.id}`;

        const checkboxHit = document.createElement('label');
        checkboxHit.className = 'checkbox-hit';
        checkboxHit.htmlFor = checkboxId;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = checkboxId;
        checkbox.className = 'task-checkbox';
        checkbox.checked = task.status === 'done';
        checkbox.setAttribute('aria-labelledby', textId);
        checkbox.addEventListener('change', () => toggleTaskDone(task.id));
        checkboxHit.appendChild(checkbox);

        // Content block
        const content = document.createElement('div');
        content.className = 'task-content';

        const titleLine = document.createElement('div');
        titleLine.className = 'task-title-line';

        if (task.pinned) {
            const pinBadge = document.createElement('span');
            pinBadge.className = 'pin-indicator';
            pinBadge.setAttribute('aria-label', 'Tâche épinglée');
            pinBadge.appendChild(icons.pin(true));
            titleLine.appendChild(pinBadge);
        }

        const textSpan = document.createElement('span');
        textSpan.id = textId;
        textSpan.className = 'task-text';
        textSpan.textContent = task.text;
        textSpan.addEventListener('dblclick', () => openTaskModal(task.id));
        titleLine.appendChild(textSpan);

        content.appendChild(titleLine);

        if (task.description) {
            const desc = document.createElement('p');
            desc.className = 'task-desc';
            desc.textContent = task.description;
            content.appendChild(desc);
        }

        content.appendChild(
            createMetadataChips(task, { showProgressStatus: true, allowSubtaskExpand: true })
        );

        // Expanded inline subtasks
        if (task.subtasks.length > 0 && expandedSubtasks.has(task.id)) {
            const subUl = document.createElement('ul');
            subUl.className = 'inline-subtasks';
            subUl.setAttribute('role', 'list');

            for (const sub of task.subtasks) {
                const subLi = document.createElement('li');
                subLi.className = sub.done ? 'inline-subtask-item is-done' : 'inline-subtask-item';

                const subLabel = document.createElement('label');
                const subCheck = document.createElement('input');
                subCheck.type = 'checkbox';
                subCheck.className = 'task-checkbox';
                subCheck.checked = sub.done;
                subCheck.addEventListener('change', () => toggleInlineSubtask(task.id, sub.id));

                const subText = document.createElement('span');
                subText.textContent = sub.text;

                subLabel.append(subCheck, subText);
                subLi.appendChild(subLabel);
                subUl.appendChild(subLi);
            }

            content.appendChild(subUl);
        }

        mainRow.append(handle, checkboxHit, content, createActionButtons(task));
        li.appendChild(mainRow);
        return li;
    }

    function createKanbanCard(task) {
        const li = document.createElement('li');
        li.className = 'kanban-card';
        li.dataset.id = task.id;
        li.draggable = true;
        if (task.status === 'done') li.classList.add('is-completed');

        li.addEventListener('dragstart', (e) => {
            draggedTaskId = task.id;
            li.classList.add('is-dragging');
            if (e.dataTransfer) {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', task.id);
            }
        });

        li.addEventListener('dragend', () => {
            draggedTaskId = null;
            li.classList.remove('is-dragging');
            document.querySelectorAll('.is-drag-over, .is-drop-target').forEach((el) => {
                el.classList.remove('is-drag-over', 'is-drop-target');
            });
        });

        li.addEventListener('dragover', (e) => {
            if (!draggedTaskId || draggedTaskId === task.id) return;
            e.preventDefault();
            e.stopPropagation();
            li.classList.add('is-drag-over');
        });

        li.addEventListener('dragleave', () => {
            li.classList.remove('is-drag-over');
        });

        li.addEventListener('drop', (e) => {
            e.preventDefault();
            e.stopPropagation();
            li.classList.remove('is-drag-over');
            if (draggedTaskId && draggedTaskId !== task.id) {
                reorderTasks(draggedTaskId, task.id, task.status);
            }
        });

        // Top row: checkbox + title
        const top = document.createElement('div');
        top.className = 'kanban-card-top';

        const checkboxId = `kanban-check-${task.id}`;
        const textId = `kanban-text-${task.id}`;

        const checkboxHit = document.createElement('label');
        checkboxHit.className = 'checkbox-hit';
        checkboxHit.htmlFor = checkboxId;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = checkboxId;
        checkbox.className = 'task-checkbox';
        checkbox.checked = task.status === 'done';
        checkbox.setAttribute('aria-labelledby', textId);
        checkbox.addEventListener('change', () => toggleTaskDone(task.id));
        checkboxHit.appendChild(checkbox);

        const titleWrap = document.createElement('div');
        titleWrap.className = 'task-title-line';
        if (task.pinned) {
            const pinBadge = document.createElement('span');
            pinBadge.className = 'pin-indicator';
            pinBadge.appendChild(icons.pin(true));
            titleWrap.appendChild(pinBadge);
        }

        const textSpan = document.createElement('span');
        textSpan.id = textId;
        textSpan.className = 'task-text';
        textSpan.textContent = task.text;
        textSpan.addEventListener('dblclick', () => openTaskModal(task.id));
        titleWrap.appendChild(textSpan);

        top.append(checkboxHit, titleWrap);
        li.appendChild(top);

        if (task.description) {
            const desc = document.createElement('p');
            desc.className = 'task-desc';
            desc.textContent = task.description;
            li.appendChild(desc);
        }

        li.appendChild(createMetadataChips(task, { showProgressStatus: false, allowSubtaskExpand: false }));

        // Footer with keyboard-accessible move arrows & actions
        const footer = document.createElement('div');
        footer.className = 'kanban-card-footer';

        const moveGroup = document.createElement('div');
        moveGroup.className = 'kanban-move-group';

        const statusOrder = ['todo', 'in_progress', 'done'];
        const currentIdx = statusOrder.indexOf(task.status);

        if (currentIdx > 0) {
            const prevStatus = statusOrder[currentIdx - 1];
            const prevBtn = document.createElement('button');
            prevBtn.type = 'button';
            prevBtn.className = 'action-btn';
            prevBtn.setAttribute('aria-label', `Déplacer « ${task.text} » vers ${STATUS_LABELS[prevStatus]}`);
            prevBtn.appendChild(icons.arrowLeft());
            prevBtn.addEventListener('click', () => setTaskStatus(task.id, prevStatus));
            moveGroup.appendChild(prevBtn);
        }

        if (currentIdx < statusOrder.length - 1) {
            const nextStatus = statusOrder[currentIdx + 1];
            const nextBtn = document.createElement('button');
            nextBtn.type = 'button';
            nextBtn.className = 'action-btn';
            nextBtn.setAttribute('aria-label', `Déplacer « ${task.text} » vers ${STATUS_LABELS[nextStatus]}`);
            nextBtn.appendChild(icons.arrowRight());
            nextBtn.addEventListener('click', () => setTaskStatus(task.id, nextStatus));
            moveGroup.appendChild(nextBtn);
        }

        footer.append(moveGroup, createActionButtons(task));
        li.appendChild(footer);
        return li;
    }

    // ========================================================================
    // Rendering: Dashboard, Toolbars, Views
    // ========================================================================
    function renderStats() {
        const total = tasks.length;
        const todo = tasks.filter((t) => t.status === 'todo').length;
        const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
        const done = tasks.filter((t) => t.status === 'done').length;
        const overdue = tasks.filter(isTaskOverdue).length;

        statTotal.textContent = String(total);
        statInProgress.textContent = String(inProgress);
        statDone.textContent = String(done);
        statOverdue.textContent = String(overdue);
        statOverdueCard.classList.toggle('has-overdue', overdue > 0);

        if (total === 0) {
            progressSection.hidden = true;
        } else {
            const percent = Math.round((done / total) * 100);
            const plural = done > 1 ? 'terminées' : 'terminée';
            progressSection.hidden = false;
            progressText.textContent = `${done} sur ${total} ${plural}`;
            progressPercent.textContent = `${percent} %`;
            progressBar.value = percent;
        }

        // Status filter counts
        const counts = { all: total, todo, in_progress: inProgress, done, overdue };
        for (const btn of statusFilterButtons) {
            const filter = btn.dataset.filter;
            btn.setAttribute('aria-pressed', String(filter === statusFilter));
            const countEl = btn.querySelector('.filter-count');
            if (countEl && filter in counts) {
                countEl.textContent = String(counts[filter]);
            }
        }

        clearCompletedBtn.hidden = done === 0;
        resetFiltersBtn.hidden = !hasActiveFilters();
    }

    function renderHistoryButtons() {
        undoBtn.disabled = undoStack.length === 0;
        redoBtn.disabled = redoStack.length === 0;
    }

    function renderViewMode() {
        document.documentElement.dataset.view = currentView;
        listView.hidden = currentView !== 'list';
        kanbanView.hidden = currentView !== 'kanban';

        for (const btn of viewButtons) {
            btn.setAttribute('aria-pressed', String(btn.dataset.viewBtn === currentView));
        }
    }

    function renderListView() {
        const visible = getVisibleTasks(false);
        taskList.replaceChildren(...visible.map(createListTaskItem));

        if (visible.length > 0) {
            emptyState.hidden = true;
            return;
        }

        emptyState.hidden = false;

        if (tasks.length === 0) {
            emptyTitle.textContent = 'Aucune tâche pour le moment';
            emptySubtitle.textContent =
                'Ajoutez votre première tâche ou chargez des exemples pour explorer toutes les fonctionnalités.';
            loadSampleBtn.hidden = false;
        } else {
            emptyTitle.textContent = 'Aucun résultat';
            emptySubtitle.textContent =
                'Aucune tâche ne correspond à votre recherche ou aux filtres sélectionnés.';
            loadSampleBtn.hidden = true;
        }
    }

    function renderKanbanView() {
        const visible = getVisibleTasks(true);

        for (const col of kanbanColumns) {
            const status = col.dataset.column;
            const listEl = col.querySelector(`[data-kanban-list="${status}"]`);
            const countEl = col.querySelector(`[data-kanban-count="${status}"]`);
            const colTasks = visible.filter((t) => t.status === status);

            if (countEl) countEl.textContent = String(colTasks.length);

            if (colTasks.length === 0) {
                const emptyLi = document.createElement('li');
                emptyLi.className = 'kanban-empty';
                emptyLi.textContent = 'Déposez une tâche ici';
                listEl.replaceChildren(emptyLi);
            } else {
                listEl.replaceChildren(...colTasks.map(createKanbanCard));
            }
        }
    }

    function render() {
        renderViewMode();
        renderStats();
        renderHistoryButtons();

        if (currentView === 'list') {
            renderListView();
        } else {
            renderKanbanView();
        }
    }

    // ========================================================================
    // Modal 1: Task Details & Subtasks Editor
    // ========================================================================
    function renderModalSubtasks() {
        const doneCount = modalSubtasksDraft.filter((s) => s.done).length;
        modalSubtaskCount.textContent = `${doneCount}/${modalSubtasksDraft.length}`;

        modalSubtaskList.replaceChildren(
            ...modalSubtasksDraft.map((sub) => {
                const li = document.createElement('li');
                li.className = sub.done ? 'modal-subtask-item is-done' : 'modal-subtask-item';

                const label = document.createElement('label');
                const check = document.createElement('input');
                check.type = 'checkbox';
                check.className = 'task-checkbox';
                check.checked = sub.done;
                check.addEventListener('change', () => {
                    sub.done = check.checked;
                    renderModalSubtasks();
                });

                const span = document.createElement('span');
                span.textContent = sub.text;
                label.append(check, span);

                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'action-btn action-delete';
                delBtn.setAttribute('aria-label', `Supprimer la sous-tâche ${sub.text}`);
                delBtn.appendChild(icons.trash());
                delBtn.addEventListener('click', () => {
                    modalSubtasksDraft = modalSubtasksDraft.filter((s) => s.id !== sub.id);
                    renderModalSubtasks();
                });

                li.append(label, delBtn);
                return li;
            })
        );
    }

    function openTaskModal(id) {
        const task = tasks.find((item) => item.id === id);
        if (!task) return;

        modalTaskId = id;
        modalSubtasksDraft = task.subtasks.map((s) => ({ ...s }));

        editTitle.value = task.text;
        editDescription.value = task.description;
        editStatus.value = task.status;
        editPriority.value = task.priority;
        editCategory.value = task.category;
        editDueDate.value = task.dueDate;
        editPinned.checked = task.pinned;
        newSubtaskInput.value = '';
        editTitleError.hidden = true;
        editTitle.removeAttribute('aria-invalid');

        renderModalSubtasks();
        taskModal.showModal();
        editTitle.focus();
    }

    function addModalSubtask() {
        const text = newSubtaskInput.value.trim();
        if (!text) return;
        modalSubtasksDraft.push({
            id: generateId('sub'),
            text: text.slice(0, 160),
            done: false,
        });
        newSubtaskInput.value = '';
        renderModalSubtasks();
        newSubtaskInput.focus();
    }

    addSubtaskBtn.addEventListener('click', addModalSubtask);
    newSubtaskInput.addEventListener('keydown', (e) => {
        if (e.isComposing) return;
        if (e.key === 'Enter') {
            e.preventDefault();
            addModalSubtask();
        }
    });

    editTaskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = editTitle.value.trim();
        if (!title) {
            editTitleError.textContent = 'Le titre est obligatoire.';
            editTitleError.hidden = false;
            editTitle.setAttribute('aria-invalid', 'true');
            editTitle.focus();
            return;
        }

        const task = tasks.find((item) => item.id === modalTaskId);
        if (!task) {
            taskModal.close();
            return;
        }

        commitMutation(
            () => {
                task.text = title.slice(0, 200);
                task.description = editDescription.value.trim().slice(0, 1000);
                task.status = VALID_STATUSES.has(editStatus.value) ? editStatus.value : 'todo';
                task.priority = VALID_PRIORITIES.has(editPriority.value) ? editPriority.value : 'medium';
                task.category = VALID_CATEGORIES.has(editCategory.value) ? editCategory.value : 'projet';
                task.dueDate = isValidIsoDate(editDueDate.value) ? editDueDate.value : '';
                task.pinned = editPinned.checked;
                task.subtasks = modalSubtasksDraft.map((s) => ({ ...s }));
            },
            { announceText: `Tâche enregistrée : ${title}` }
        );

        taskModal.close();
        showToast('Tâche enregistrée');
    });

    modalDeleteTaskBtn.addEventListener('click', () => {
        const idToDelete = modalTaskId;
        taskModal.close();
        if (idToDelete) deleteTask(idToDelete);
    });

    // ========================================================================
    // Modal 2: Pomodoro Focus Timer (Web Audio API chime)
    // ========================================================================
    function playChime() {
        if (!pomoState.soundEnabled) return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;

        try {
            const ctx = new AudioCtx();
            const now = ctx.currentTime;
            const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 soft chord

            notes.forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.14);

                gain.gain.setValueAtTime(0.001, now + idx * 0.14);
                gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.14 + 0.03);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.45);

                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + idx * 0.14);
                osc.stop(now + idx * 0.14 + 0.48);
            });
        } catch {
            // AudioContext may be blocked until user interaction.
        }
    }

    function formatTimer(totalSeconds) {
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    function renderPomodoro() {
        const formatted = formatTimer(pomoState.remainingSeconds);
        const total = POMO_MODES[pomoState.mode].seconds;
        const progress = 1 - pomoState.remainingSeconds / total;
        const offset = RING_CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, progress)));

        pomodoroDisplay.textContent = formatted;
        pomodoroModeLabel.textContent = POMO_MODES[pomoState.mode].label;
        pomodoroRingProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);
        pomodoroRingProgress.style.strokeDashoffset = String(offset);

        pomodoroStartBtn.textContent = pomoState.running ? 'Pause' : 'Démarrer';
        pomodoroSessionCount.textContent = String(pomoState.sessionsToday);

        for (const btn of pomodoroModeButtons) {
            btn.setAttribute('aria-pressed', String(btn.dataset.pomoMode === pomoState.mode));
        }

        pomodoroOpenBtn.classList.toggle('is-running', pomoState.running);
        pomodoroBadge.hidden = !pomoState.running;
        pomodoroBadge.textContent = formatted;

        if (pomoState.running) {
            document.title = `${formatted} · ${POMO_MODES[pomoState.mode].label} — TaskFlow`;
        } else {
            document.title = BASE_TITLE;
        }
    }

    function populatePomodoroTasks() {
        const currentValue = pomoState.taskId;
        pomodoroTaskSelect.replaceChildren();

        const defaultOpt = document.createElement('option');
        defaultOpt.value = '';
        defaultOpt.textContent = 'Aucune tâche sélectionnée';
        pomodoroTaskSelect.appendChild(defaultOpt);

        for (const task of tasks) {
            if (task.status === 'done') continue;
            const opt = document.createElement('option');
            opt.value = task.id;
            opt.textContent = task.text;
            pomodoroTaskSelect.appendChild(opt);
        }

        pomodoroTaskSelect.value = currentValue;
    }

    function stopPomodoroInterval() {
        if (pomoState.intervalId !== null) {
            clearInterval(pomoState.intervalId);
            pomoState.intervalId = null;
        }
        pomoState.running = false;
        pomoState.endTime = null;
    }

    function finishPomodoroSession() {
        stopPomodoroInterval();
        playChime();

        if (pomoState.mode === 'focus') {
            pomoState.sessionsToday += 1;
            saveTodayPomoSessions(pomoState.sessionsToday);
            announce('Session focus terminée ! Temps de faire une pause.');
            showToast('Session focus terminée !');
        } else {
            announce('Pause terminée ! Prêt à reprendre.');
            showToast('Pause terminée !');
        }

        pomoState.remainingSeconds = POMO_MODES[pomoState.mode].seconds;
        renderPomodoro();
    }

    function togglePomodoro() {
        if (pomoState.running) {
            stopPomodoroInterval();
            renderPomodoro();
            return;
        }

        pomoState.running = true;
        pomoState.endTime = Date.now() + pomoState.remainingSeconds * 1000;
        pomoState.intervalId = setInterval(() => {
            const left = Math.max(0, Math.ceil((pomoState.endTime - Date.now()) / 1000));
            pomoState.remainingSeconds = left;
            renderPomodoro();
            if (left <= 0) {
                finishPomodoroSession();
            }
        }, 250);

        renderPomodoro();
    }

    function setPomodoroMode(mode) {
        if (!(mode in POMO_MODES)) return;
        stopPomodoroInterval();
        pomoState.mode = mode;
        pomoState.remainingSeconds = POMO_MODES[mode].seconds;
        renderPomodoro();
    }

    function openPomodoroModal(linkedTaskId = null) {
        if (typeof linkedTaskId === 'string') {
            pomoState.taskId = linkedTaskId;
        }
        populatePomodoroTasks();
        renderPomodoro();
        pomodoroModal.showModal();
    }

    pomodoroOpenBtn.addEventListener('click', () => openPomodoroModal());
    pomodoroStartBtn.addEventListener('click', togglePomodoro);
    pomodoroResetBtn.addEventListener('click', () => {
        stopPomodoroInterval();
        pomoState.remainingSeconds = POMO_MODES[pomoState.mode].seconds;
        renderPomodoro();
    });

    pomodoroSoundBtn.addEventListener('click', () => {
        pomoState.soundEnabled = !pomoState.soundEnabled;
        pomodoroSoundBtn.setAttribute('aria-pressed', String(pomoState.soundEnabled));
        pomodoroSoundBtn.setAttribute(
            'aria-label',
            pomoState.soundEnabled ? 'Son de fin activé' : 'Son de fin coupé'
        );
        pomodoroSoundBtn.style.opacity = pomoState.soundEnabled ? '1' : '0.45';
    });

    pomodoroTaskSelect.addEventListener('change', () => {
        pomoState.taskId = pomodoroTaskSelect.value;
    });

    for (const btn of pomodoroModeButtons) {
        btn.addEventListener('click', () => setPomodoroMode(btn.dataset.pomoMode));
    }

    // ========================================================================
    // Modal 3: Import / Export JSON & CSV + Sample Data + Safe Reset
    // ========================================================================
    function triggerDownload(filename, content, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function exportJson() {
        const payload = {
            app: 'TaskFlow',
            version: 2,
            exportedAt: new Date().toISOString(),
            tasks,
        };
        triggerDownload(
            `taskflow-backup-${getTodayIso()}.json`,
            JSON.stringify(payload, null, 2),
            'application/json;charset=utf-8'
        );
        dataModal.close();
        showToast('Export JSON téléchargé');
    }

    function escapeCsvCell(value) {
        const str = String(value ?? '');
        if (/[";\r\n]/.test(str)) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    }

    function exportCsv() {
        const header = ['Titre', 'Statut', 'Priorité', 'Catégorie', 'Échéance', 'Épinglée', 'Sous-tâches', 'Description'];
        const rows = tasks.map((t) => {
            const subSummary =
                t.subtasks.length > 0
                    ? `${t.subtasks.filter((s) => s.done).length}/${t.subtasks.length}`
                    : '';
            return [
                t.text,
                STATUS_LABELS[t.status],
                PRIORITY_LABELS[t.priority],
                CATEGORY_LABELS[t.category],
                t.dueDate,
                t.pinned ? 'Oui' : 'Non',
                subSummary,
                t.description,
            ]
                .map(escapeCsvCell)
                .join(';');
        });

        // Prefix UTF-8 BOM for clean French accent rendering in Excel
        const csv = `\uFEFF${header.join(';')}\r\n${rows.join('\r\n')}`;
        triggerDownload(`taskflow-export-${getTodayIso()}.csv`, csv, 'text/csv;charset=utf-8');
        dataModal.close();
        showToast('Export CSV téléchargé');
    }

    function handleImportFile(file) {
        importFeedback.hidden = true;
        if (!file) return;

        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(String(reader.result));
                const rawList = Array.isArray(parsed)
                    ? parsed
                    : parsed && Array.isArray(parsed.tasks)
                        ? parsed.tasks
                        : null;

                if (!rawList) {
                    throw new Error('Format JSON non reconnu.');
                }

                const imported = rawList
                    .map((item, idx) => normalizeTask(item, idx))
                    .filter(Boolean);

                if (imported.length === 0) {
                    throw new Error('Aucune tâche valide trouvée dans ce fichier.');
                }

                const modeInput = dataModal.querySelector('input[name="importMode"]:checked');
                const mode = modeInput ? modeInput.value : 'merge';

                commitMutation(
                    () => {
                        if (mode === 'replace') {
                            tasks = imported;
                        } else {
                            const existingIds = new Set(tasks.map((t) => t.id));
                            for (const item of imported) {
                                if (existingIds.has(item.id)) {
                                    item.id = generateId('task');
                                }
                                existingIds.add(item.id);
                            }
                            tasks = [...imported, ...tasks];
                        }
                    },
                    { announceText: `${imported.length} tâches importées.` }
                );

                dataModal.close();
                showToast(`${imported.length} tâches importées`, { undoable: true });
            } catch (err) {
                importFeedback.textContent = err instanceof Error ? err.message : 'Fichier JSON invalide.';
                importFeedback.hidden = false;
            } finally {
                importFileInput.value = '';
            }
        };
        reader.readAsText(file, 'utf-8');
    }

    function loadSampleTasks() {
        const samples = [
            {
                id: generateId('task'),
                text: 'Finaliser le portfolio BTS SIO',
                description: 'Ajouter la démo interactive TaskFlow, les captures clair/sombre et le lien GitHub Pages.',
                status: 'in_progress',
                priority: 'high',
                category: 'projet',
                dueDate: getTodayIso(),
                pinned: true,
                subtasks: [
                    { id: generateId('sub'), text: 'Rédiger un README détaillé', done: true },
                    { id: generateId('sub'), text: 'Tester la navigation clavier', done: true },
                    { id: generateId('sub'), text: 'Publier sur GitHub Pages', done: false },
                ],
                order: 0,
                createdAt: Date.now() - 4000,
            },
            {
                id: generateId('task'),
                text: 'Préparer la fiche E5 — Sécurité front-end',
                description: 'Documenter la prévention XSS via createElement / textContent et la validation des imports JSON.',
                status: 'todo',
                priority: 'high',
                category: 'cours',
                dueDate: addDaysIso(-1),
                pinned: false,
                subtasks: [
                    { id: generateId('sub'), text: 'Lister les vulnérabilités corrigées', done: false },
                    { id: generateId('sub'), text: 'Capturer un exemple avant / après', done: false },
                ],
                order: 1,
                createdAt: Date.now() - 3000,
            },
            {
                id: generateId('task'),
                text: 'Optimiser les performances CSS & accessibilité',
                description: 'Vérifier les contrastes WCAG AA en mode sombre et les cibles tactiles sur mobile.',
                status: 'in_progress',
                priority: 'medium',
                category: 'travail',
                dueDate: addDaysIso(1),
                pinned: false,
                subtasks: [],
                order: 2,
                createdAt: Date.now() - 2000,
            },
            {
                id: generateId('task'),
                text: 'Mettre à jour le CV développeur',
                description: 'Ajouter le lien direct vers le portfolio et les projets refondus.',
                status: 'todo',
                priority: 'low',
                category: 'perso',
                dueDate: addDaysIso(4),
                pinned: false,
                subtasks: [],
                order: 3,
                createdAt: Date.now() - 1000,
            },
            {
                id: generateId('task'),
                text: 'Refondre l’interface de la To-Do List',
                description: 'Passage d’un prototype basique à une application complète avec Kanban, Pomodoro et Undo/Redo.',
                status: 'done',
                priority: 'medium',
                category: 'projet',
                dueDate: getTodayIso(),
                pinned: false,
                subtasks: [
                    { id: generateId('sub'), text: 'Design minimaliste clair/sombre', done: true },
                    { id: generateId('sub'), text: 'Vue Kanban + Drag & Drop', done: true },
                ],
                order: 4,
                createdAt: Date.now() - 5000,
            },
        ];

        resetAllFilters();
        commitMutation(
            () => {
                tasks = [...samples, ...tasks];
            },
            { announceText: '5 tâches d’exemple chargées.' }
        );

        if (dataModal.open) dataModal.close();
        showToast('Exemples chargés', { undoable: true });
    }

    function disarmResetButton() {
        resetArmed = false;
        clearTimeout(resetConfirmTimer);
        resetAllBtn.textContent = 'Tout effacer';
    }

    resetAllBtn.addEventListener('click', () => {
        if (tasks.length === 0) {
            dataModal.close();
            return;
        }

        if (!resetArmed) {
            resetArmed = true;
            resetAllBtn.textContent = 'Confirmer la suppression ?';
            resetConfirmTimer = setTimeout(disarmResetButton, 4000);
            return;
        }

        disarmResetButton();
        commitMutation(
            () => {
                tasks = [];
                expandedSubtasks.clear();
            },
            { announceText: 'Toutes les tâches ont été effacées.' }
        );
        dataModal.close();
        showToast('Toutes les tâches effacées', { undoable: true });
    });

    dataOpenBtn.addEventListener('click', () => {
        importFeedback.hidden = true;
        disarmResetButton();
        dataModal.showModal();
    });

    exportJsonBtn.addEventListener('click', exportJson);
    exportCsvBtn.addEventListener('click', exportCsv);
    importJsonBtn.addEventListener('click', () => importFileInput.click());
    importFileInput.addEventListener('change', () => handleImportFile(importFileInput.files?.[0]));
    modalLoadSampleBtn.addEventListener('click', loadSampleTasks);
    loadSampleBtn.addEventListener('click', loadSampleTasks);

    // ========================================================================
    // Kanban Column Drop Zones & Quick Add
    // ========================================================================
    for (const col of kanbanColumns) {
        const status = col.dataset.column;

        col.addEventListener('dragover', (e) => {
            if (!draggedTaskId) return;
            e.preventDefault();
            col.classList.add('is-drop-target');
        });

        col.addEventListener('dragleave', (e) => {
            if (!col.contains(e.relatedTarget)) {
                col.classList.remove('is-drop-target');
            }
        });

        col.addEventListener('drop', (e) => {
            e.preventDefault();
            col.classList.remove('is-drop-target');
            if (draggedTaskId) {
                reorderTasks(draggedTaskId, null, status);
            }
        });
    }

    for (const btn of kanbanQuickAddButtons) {
        btn.addEventListener('click', () => {
            const status = btn.dataset.quickStatus;
            if (status === 'todo' || status === 'in_progress') {
                taskStatus.value = status;
            }
            taskInput.focus();
            taskInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
    }

    // ========================================================================
    // Global Event Listeners & Keyboard Shortcuts
    // ========================================================================
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        addTaskFromComposer();
    });

    taskInput.addEventListener('input', () => {
        if (taskInput.value.trim() !== '') {
            clearFormError();
        }
    });

    searchInput.addEventListener('input', () => {
        searchQuery = searchInput.value;
        render();
    });

    sortSelect.addEventListener('change', () => {
        sortBy = sortSelect.value;
        render();
    });

    for (const btn of viewButtons) {
        btn.addEventListener('click', () => {
            const nextView = btn.dataset.viewBtn;
            if (nextView !== 'list' && nextView !== 'kanban') return;
            if (nextView === currentView) return;
            currentView = nextView;
            saveView(currentView);
            render();
        });
    }

    for (const btn of statusFilterButtons) {
        btn.addEventListener('click', () => {
            const next = btn.dataset.filter;
            if (!next || next === statusFilter) return;
            statusFilter = next;
            render();
        });
    }

    filterPriority.addEventListener('change', () => {
        priorityFilter = filterPriority.value;
        render();
    });

    filterCategory.addEventListener('change', () => {
        categoryFilter = filterCategory.value;
        render();
    });

    resetFiltersBtn.addEventListener('click', resetAllFilters);
    clearCompletedBtn.addEventListener('click', clearCompletedTasks);
    undoBtn.addEventListener('click', undo);
    redoBtn.addEventListener('click', redo);
    themeToggleBtn.addEventListener('click', toggleTheme);
    shortcutsOpenBtn.addEventListener('click', () => shortcutsModal.showModal());

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.isComposing) return;

        const active = document.activeElement;
        const isTyping =
            active instanceof HTMLInputElement ||
            active instanceof HTMLTextAreaElement ||
            active instanceof HTMLSelectElement ||
            Boolean(active && active.isContentEditable);

        // Undo / Redo outside text editing & modals
        if ((e.ctrlKey || e.metaKey) && !isTyping && !isAnyModalOpen()) {
            const key = e.key.toLowerCase();
            if (key === 'z' && !e.shiftKey) {
                e.preventDefault();
                undo();
                return;
            }
            if (key === 'y' || (key === 'z' && e.shiftKey)) {
                e.preventDefault();
                redo();
                return;
            }
        }

        if (isTyping || isAnyModalOpen() || e.ctrlKey || e.metaKey || e.altKey) {
            return;
        }

        if (e.key === '/') {
            e.preventDefault();
            searchInput.focus();
            searchInput.select();
        } else if (e.key.toLowerCase() === 'n') {
            e.preventDefault();
            taskInput.focus();
        } else if (e.key.toLowerCase() === 'v') {
            e.preventDefault();
            currentView = currentView === 'list' ? 'kanban' : 'list';
            saveView(currentView);
            render();
            announce(currentView === 'kanban' ? 'Vue Kanban activée.' : 'Vue Liste activée.');
        } else if (e.key.toLowerCase() === 'p') {
            e.preventDefault();
            openPomodoroModal();
        } else if (e.key.toLowerCase() === 't') {
            e.preventDefault();
            toggleTheme();
        } else if (e.key === '?') {
            e.preventDefault();
            shortcutsModal.showModal();
        }
    });

    // ========================================================================
    // Initialization
    // ========================================================================
    function renderDate() {
        if (!currentDateEl) return;
        currentDateEl.textContent = new Intl.DateTimeFormat('fr-FR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
        }).format(new Date());
    }

    setupDialogs();
    renderDate();
    renderPomodoro();
    render();
})();
