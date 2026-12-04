(function () {
  'use strict';

  const Store = window.CodeZeroStore;
  const FC = window.FlowchartKit;

  const state = {
    user: null,
    mode: 'checking',
    authTab: 'login', // 'login' | 'register'
    authRole: 'student',
    authError: '',
    view: 'modules', // 'modules' | 'diagrams' | 'sandbox' | 'submissions' | 'teacher'
    teacherTab: 'overview', // 'overview' | 'submissions' | 'diagrams' | 'create'
    teacherData: null,
    teacherFilterStudent: 'all',
    teacherFlash: '',

    moduleIdx: 0,
    exerciseIdx: 0,
    theoryOpen: true,

    submissions: [],
    completed: {}, // { exerciseId: submissionObj }
    savedCode: {},
    orderState: {},
    quizAnswers: {},
    customExercises: [],

    // Flowchart state
    diagrams: [],
    fcId: null,
    fcTitle: 'Verificar mayoría de edad',
    fcNodes: JSON.parse(JSON.stringify(FC.TEMPLATES[0].nodes)),
    fcEdges: JSON.parse(JSON.stringify(FC.TEMPLATES[0].edges)),
    fcSelectedId: null,
    fcConnectMode: false,
    fcConnectFrom: null,
    fcConnectLabel: '',
    fcValidation: null,
    fcGeneratedCode: '',
    fcStatusMsg: '',

    // Sandbox
    sandboxTitle: 'Mi algoritmo libre',
    sandboxCode: 'INICIO\n  // Escribe tu propio algoritmo aquí\n  \nFIN',
    sandboxInput: '',
    sandboxOutput: '',
    sandboxError: false,
    sandboxEvalHtml: '',

    lightTheme: false,
    menuOpen: false,
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDate(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    if (isNaN(d.getTime())) return String(ts);
    return d.toLocaleString('es-MX', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function syncTopXp() {
    const { xp } = computeStats();
    document.querySelectorAll('.topbar-xp').forEach((el) => {
      el.textContent = `${xp} XP`;
    });
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    if (copy.length > 1 && copy.every((v, idx) => v === arr[idx])) {
      [copy[0], copy[1]] = [copy[1], copy[0]];
    }
    return copy;
  }

  function getCurriculumWithCustom() {
    return window.CURRICULUM.map((mod) => ({
      ...mod,
      exercises: [
        ...mod.exercises,
        ...state.customExercises.filter((ce) => ce.moduleId === mod.id),
      ],
    }));
  }

  function computeStats() {
    const mods = getCurriculumWithCustom();
    let total = 0;
    let done = 0;
    let xp = 0;
    for (const mod of mods) {
      for (const ex of mod.exercises) {
        total++;
        const sub = state.completed[ex.id];
        if (sub && sub.passed) {
          done++;
          xp += sub.xp_awarded || ex.xp || 50;
        }
      }
    }
    for (const s of state.submissions) {
      if (s.module_id === 'sandbox' && s.passed) {
        xp += s.xp_awarded || 40;
      }
    }
    return { total, done, xp };
  }

  function attachTabSupport(textarea) {
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        textarea.value = textarea.value.substring(0, start) + '  ' + textarea.value.substring(end);
        textarea.selectionStart = textarea.selectionEnd = start + 2;
      }
    });
  }

  async function hydrateSession() {
    state.mode = await Store.getMode();
    const me = await Store.me();
    if (!me) {
      state.user = null;
      render();
      return;
    }
    state.user = me.user;
    state.submissions = me.submissions || [];
    state.diagrams = me.diagrams || [];
    state.completed = {};
    state.savedCode = {};
    for (const s of state.submissions) {
      state.completed[s.exercise_id] = s;
      if (s.code) state.savedCode[s.exercise_id] = s.code;
    }
    state.customExercises = await Store.getCustomExercises();
    if (state.user.role === 'teacher') {
      state.view = 'teacher';
      state.teacherData = await Store.teacherOverview();
    } else {
      state.view = 'modules';
    }
    render();
  }

  async function refreshUserData() {
    const me = await Store.me();
    if (!me) return;
    state.submissions = me.submissions || [];
    state.diagrams = me.diagrams || [];
    state.completed = {};
    for (const s of state.submissions) {
      state.completed[s.exercise_id] = s;
    }
    state.customExercises = await Store.getCustomExercises();
    if (state.user?.role === 'teacher') {
      state.teacherData = await Store.teacherOverview();
    }
  }

  function render() {
    document.body.classList.toggle('light', state.lightTheme);
    if (!state.user) {
      renderAuth();
    } else {
      renderAppShell();
    }
  }

  /* ==================== AUTH SCREEN ==================== */
  function renderAuth() {
    const root = document.getElementById('root');
    const isReg = state.authTab === 'register';

    root.innerHTML = `
      <div class="auth-page">
        <div class="auth-shell">
          <div class="auth-hero">
            <span class="module-pill">Curso de Programación desde 0</span>
            <h1>Aprende lógica, pseudocódigo y diagramas <span style="color:var(--accent)">practicando</span></h1>
            <p class="lead">
              Inicia sesión como estudiante para resolver algoritmos con evaluación automática y construir diagramas de flujo, o entra como profesor para crear retos y revisar entregas.
            </p>
            <div class="auth-features">
              <div class="auth-feat">
                <strong>Evaluador automático</strong>
                Escribe pseudocódigo en español y valida tu algoritmo con pruebas reales.
              </div>
              <div class="auth-feat">
                <strong>Diagramas de flujo</strong>
                Crea nodos, conecta flechas Sí/No, valida la lógica y genera pseudocódigo.
              </div>
              <div class="auth-feat">
                <strong>Progreso por módulos</strong>
                6 módulos desde Algoritmos hasta Funciones + Laboratorio libre.
              </div>
              <div class="auth-feat">
                <strong>Panel para Profesor</strong>
                Crea nuevos retos con pruebas, revisa código y diagramas y deja comentarios.
              </div>
            </div>
            <div style="margin-top:16px; display:flex; gap:10px; flex-wrap:wrap;">
              <a href="presentacion.html" target="_blank" class="btn sm">Presentación Parte 1 ↗</a>
              <a href="presentacion-parte-2.html" target="_blank" class="btn sm">Presentación Parte 2 ↗</a>
            </div>
          </div>

          <div class="auth-card">
            <div class="nav-tabs">
              <button class="nav-tab ${!isReg ? 'active' : ''}" id="authTabLogin">Iniciar sesión</button>
              <button class="nav-tab ${isReg ? 'active' : ''}" id="authTabReg">Crear cuenta</button>
            </div>

            <form id="authForm" style="display:flex; flex-direction:column; gap:13px;">
              ${
                isReg
                  ? `
                <div class="form-group">
                  <label>Tipo de cuenta</label>
                  <div class="role-grid">
                    <button type="button" class="role-btn ${state.authRole === 'student' ? 'active' : ''}" data-role="student">Estudiante</button>
                    <button type="button" class="role-btn ${state.authRole === 'teacher' ? 'active' : ''}" data-role="teacher">Profesor</button>
                  </div>
                </div>
                <div class="form-group">
                  <label>Nombre completo</label>
                  <input class="input-field" id="authName" placeholder="Ej. Carlos Ramírez" required />
                </div>
              `
                  : ''
              }

              <div class="form-group">
                <label>Correo electrónico</label>
                <input class="input-field" id="authEmail" type="email" placeholder="nombre@codezero.edu" required />
              </div>

              <div class="form-group">
                <label>Contraseña</label>
                <input class="input-field" id="authPass" type="password" placeholder="Mínimo 4 caracteres" required />
              </div>

              ${state.authError ? `<div class="feedback err">${escapeHtml(state.authError)}</div>` : ''}

              <button type="submit" class="btn primary" style="justify-content:center; padding:11px;">
                ${isReg ? 'Crear cuenta y entrar' : 'Iniciar sesión'}
              </button>
            </form>

            <div class="demo-box">
              <small>Acceso rápido de demostración (1 clic):</small>
              <div class="role-grid" style="grid-template-columns: repeat(3, 1fr);">
                <button class="btn sm" id="demoStudent" style="justify-content:center;">Emiliano</button>
                <button class="btn sm" id="demoXimena" style="justify-content:center;">Ximena</button>
                <button class="btn sm" id="demoTeacher" style="justify-content:center;">Profesor</button>
              </div>
              <small style="opacity:0.8;">
                Emiliano: <code>emiliano@codezero.edu</code> / <code>alumno123</code><br>
                Ximena: <code>ximena@codezero.edu</code> / <code>ximena123</code><br>
                Profesor: <code>profesor@codezero.edu</code> / <code>profe123</code>
              </small>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('authTabLogin').addEventListener('click', () => {
      state.authTab = 'login';
      state.authError = '';
      renderAuth();
    });
    document.getElementById('authTabReg').addEventListener('click', () => {
      state.authTab = 'register';
      state.authError = '';
      renderAuth();
    });

    root.querySelectorAll('[data-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.authRole = btn.dataset.role;
        renderAuth();
      });
    });

    document.getElementById('authForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      state.authError = '';
      const email = document.getElementById('authEmail').value;
      const password = document.getElementById('authPass').value;
      try {
        if (isReg) {
          const name = document.getElementById('authName').value;
          await Store.register({ name, email, password, role: state.authRole });
        } else {
          await Store.login({ email, password });
        }
        await hydrateSession();
      } catch (err) {
        state.authError = err.message;
        renderAuth();
      }
    });

    document.getElementById('demoStudent').addEventListener('click', async () => {
      try {
        await Store.login({ email: 'emiliano@codezero.edu', password: 'alumno123' });
        await hydrateSession();
      } catch (err) {
        state.authError = err.message;
        renderAuth();
      }
    });

    document.getElementById('demoXimena').addEventListener('click', async () => {
      try {
        await Store.login({ email: 'ximena@codezero.edu', password: 'ximena123' });
        await hydrateSession();
      } catch (err) {
        state.authError = err.message;
        renderAuth();
      }
    });

    document.getElementById('demoTeacher').addEventListener('click', async () => {
      try {
        await Store.login({ email: 'profesor@codezero.edu', password: 'profe123' });
        await hydrateSession();
      } catch (err) {
        state.authError = err.message;
        renderAuth();
      }
    });
  }

  /* ==================== APP SHELL ==================== */
  function renderAppShell() {
    const root = document.getElementById('root');
    const mods = getCurriculumWithCustom();
    const { total, done, xp } = computeStats();
    const isTeacher = state.user.role === 'teacher';

    root.innerHTML = `
      <div class="app">
        <header class="topbar">
          <div class="topbar-left">
            <button class="menu-btn" id="menuToggleBtn" aria-label="Abrir menú">☰ Menú</button>
            <div class="brand" style="padding:0;">
              <div class="brand-icon" style="width:32px; height:32px; font-size:13px;">&lt;/&gt;</div>
              <div>
                <div class="brand-title" style="font-size:15px;">CodeZero</div>
              </div>
            </div>
            <nav class="topbar-nav" aria-label="Navegación rápida">
              ${isTeacher ? `<button class="topbar-tab ${state.view === 'teacher' ? 'active' : ''}" data-view="teacher">★ Profesor</button>` : ''}
              <button class="topbar-tab ${state.view === 'modules' ? 'active' : ''}" data-view="modules">Módulos</button>
              <button class="topbar-tab ${state.view === 'sandbox' ? 'active' : ''}" data-view="sandbox">▶ Laboratorio Libre</button>
              <button class="topbar-tab ${state.view === 'diagrams' ? 'active' : ''}" data-view="diagrams">◇ Diagramas</button>
              <button class="topbar-tab ${state.view === 'submissions' ? 'active' : ''}" data-view="submissions">Entregas</button>
            </nav>
          </div>

          <div class="topbar-right">
            ${!isTeacher ? `<span class="xp-badge topbar-xp">${xp} XP</span>` : ''}
            <span style="font-size:13px; color:var(--text-soft); font-weight:600;">${escapeHtml(state.user.name)}</span>
            <span class="user-role ${isTeacher ? 'teacher' : ''}" style="font-size:10.5px;">${isTeacher ? 'Profesor' : 'Estudiante'}</span>
          </div>
        </header>

        <nav class="mobile-bar" aria-label="Navegación móvil">
          ${isTeacher ? `<button class="topbar-tab ${state.view === 'teacher' ? 'active' : ''}" data-view="teacher">★ Profe</button>` : ''}
          <button class="topbar-tab ${state.view === 'modules' ? 'active' : ''}" data-view="modules">Módulos</button>
          <button class="topbar-tab ${state.view === 'sandbox' ? 'active' : ''}" data-view="sandbox">▶ Libre</button>
          <button class="topbar-tab ${state.view === 'diagrams' ? 'active' : ''}" data-view="diagrams">◇ Diagramas</button>
          <button class="topbar-tab ${state.view === 'submissions' ? 'active' : ''}" data-view="submissions">Entregas</button>
        </nav>

        <div class="sidebar-backdrop ${state.menuOpen ? 'open' : ''}" id="sidebarBackdrop"></div>

        <aside class="sidebar ${state.menuOpen ? 'open' : ''}" id="sidebarDrawer">
          <div class="drawer-head">
            <div class="brand" style="padding:0;">
              <div class="brand-icon">&lt;/&gt;</div>
              <div>
                <div class="brand-title">CodeZero</div>
                <div class="brand-sub">${state.mode === 'supabase' ? 'Conectado a Supabase' : state.mode === 'api' ? 'Conectado a SQLite' : 'Modo GitHub Pages'}</div>
              </div>
            </div>
            <button class="drawer-close" id="menuCloseBtn" title="Cerrar menú">✕</button>
          </div>

          <div class="user-card">
            <div>
              <div class="user-name">${escapeHtml(state.user.name)}</div>
              <div class="user-role ${isTeacher ? 'teacher' : ''}">${isTeacher ? 'Profesor' : 'Estudiante'}</div>
            </div>
            <button class="btn sm" id="logoutBtn">Salir</button>
          </div>

          ${
            !isTeacher
              ? `
            <div class="progress-card">
              <div class="progress-row">
                <span>${done} / ${total} ejercicios</span>
                <span class="xp-badge">${xp} XP</span>
              </div>
              <div class="bar-track">
                <div class="bar-fill" style="width:${total ? Math.round((done / total) * 100) : 0}%"></div>
              </div>
            </div>
          `
              : ''
          }

          <div class="nav-stack">
            ${
              isTeacher
                ? `<button class="nav-pill ${state.view === 'teacher' ? 'active' : ''}" data-view="teacher">
                     <span>Panel Profesor</span><span>★</span>
                   </button>`
                : ''
            }
            <button class="nav-pill ${state.view === 'modules' ? 'active' : ''}" data-view="modules">
              <span>Módulos de Práctica</span><span>${mods.length}</span>
            </button>
            <button class="nav-pill ${state.view === 'diagrams' ? 'active' : ''}" data-view="diagrams">
              <span>Diagramas de Flujo</span><span>◇</span>
            </button>
            <button class="nav-pill ${state.view === 'sandbox' ? 'active' : ''}" data-view="sandbox">
              <span>Laboratorio Libre</span><span>▶</span>
            </button>
            <button class="nav-pill ${state.view === 'submissions' ? 'active' : ''}" data-view="submissions">
              <span>Mis Entregas</span><span>${state.submissions.length}</span>
            </button>
            <a href="presentacion.html" target="_blank" class="nav-pill" style="text-decoration:none;">
              <span>Presentación Parte 1</span><span>↗</span>
            </a>
            <a href="presentacion-parte-2.html" target="_blank" class="nav-pill" style="text-decoration:none;">
              <span>Presentación Parte 2</span><span>↗</span>
            </a>
          </div>

          ${
            state.view === 'modules'
              ? `
            <nav class="module-list">
              ${mods
                .map((mod, idx) => {
                  const doneInMod = mod.exercises.filter((e) => state.completed[e.id]?.passed).length;
                  const allDone = doneInMod === mod.exercises.length && mod.exercises.length > 0;
                  return `
                    <button class="module-item ${idx === state.moduleIdx ? 'active' : ''}" data-mod="${idx}">
                      <span class="mod-num" style="color:${mod.color}; border:1px solid ${mod.color}44;">${mod.number}</span>
                      <span class="mod-info">
                        <div class="mod-name">${escapeHtml(mod.title)}</div>
                        <div class="mod-meta">${doneInMod}/${mod.exercises.length} completados</div>
                      </span>
                      ${allDone ? '<span class="mod-check">✓</span>' : ''}
                    </button>
                  `;
                })
                .join('')}
            </nav>
          `
              : '<div style="flex:1"></div>'
          }

          <div class="sidebar-footer">
            <button class="btn sm" id="themeToggle" style="flex:1; justify-content:center;">
              ${state.lightTheme ? 'Tema oscuro' : 'Tema claro'}
            </button>
          </div>
        </aside>

        <main class="main" id="mainContent"></main>
      </div>
    `;

    function setMenuOpen(open) {
      state.menuOpen = open;
      document.getElementById('sidebarDrawer')?.classList.toggle('open', open);
      document.getElementById('sidebarBackdrop')?.classList.toggle('open', open);
    }

    document.getElementById('menuToggleBtn').addEventListener('click', () => setMenuOpen(!state.menuOpen));
    document.getElementById('menuCloseBtn').addEventListener('click', () => setMenuOpen(false));
    document.getElementById('sidebarBackdrop').addEventListener('click', () => setMenuOpen(false));

    document.getElementById('logoutBtn').addEventListener('click', async () => {
      state.menuOpen = false;
      await Store.logout();
      state.user = null;
      render();
    });

    document.getElementById('themeToggle').addEventListener('click', () => {
      state.lightTheme = !state.lightTheme;
      render();
    });

    root.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.view = btn.dataset.view;
        state.menuOpen = false;
        if (state.view === 'teacher') {
          state.teacherData = await Store.teacherOverview();
        }
        render();
      });
    });

    root.querySelectorAll('[data-mod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.moduleIdx = Number(btn.dataset.mod);
        state.exerciseIdx = 0;
        state.menuOpen = false;
        render();
      });
    });

    if (state.view === 'teacher') renderTeacherView();
    else if (state.view === 'diagrams') renderDiagramsView();
    else if (state.view === 'sandbox') renderSandboxView();
    else if (state.view === 'submissions') renderMySubmissionsView();
    else renderModuleView();
  }

  /* ==================== MODULES VIEW ==================== */
  function renderModuleView() {
    const mods = getCurriculumWithCustom();
    const mod = mods[state.moduleIdx];
    if (!mod) return;
    if (state.exerciseIdx >= mod.exercises.length) state.exerciseIdx = 0;
    const ex = mod.exercises[state.exerciseIdx];
    const sub = state.completed[ex.id];
    const main = document.getElementById('mainContent');

    main.innerHTML = `
      <div class="module-header">
        <div>
          <span class="module-pill" style="color:${mod.color}; border-color:${mod.color}55; background:${mod.color}18;">
            Módulo ${mod.number}
          </span>
          <h1>${escapeHtml(mod.title)}</h1>
          <p class="lead">${escapeHtml(mod.subtitle)}</p>
        </div>
      </div>

      <section class="theory-card">
        <button class="theory-toggle" id="theoryToggle">
          <span>Guía rápida del módulo</span>
          <span>${state.theoryOpen ? 'Ocultar ▲' : 'Mostrar ▼'}</span>
        </button>
        ${
          state.theoryOpen
            ? `<div class="theory-body">
                 <p>${mod.theory.summary}</p>
                 <ul>${mod.theory.points.map((p) => `<li>${p}</li>`).join('')}</ul>
               </div>`
            : ''
        }
      </section>

      <div class="ex-tabs">
        ${mod.exercises
          .map((item, idx) => {
            const isDone = !!state.completed[item.id]?.passed;
            return `
              <button class="ex-tab ${idx === state.exerciseIdx ? 'active' : ''} ${isDone ? 'done' : ''}" data-ex="${idx}">
                ${isDone ? '<span class="done-dot">✓</span>' : `<span>${idx + 1}.</span>`}
                <span>${escapeHtml(item.title)}${item.isCustom ? ' ★' : ''}</span>
              </button>
            `;
          })
          .join('')}
      </div>

      ${
        sub && sub.teacher_feedback
          ? `<div class="feedback-banner"><strong>Comentario del profesor:</strong> ${escapeHtml(sub.teacher_feedback)}</div>`
          : ''
      }

      <section class="exercise-card" id="exerciseContainer"></section>
    `;

    document.getElementById('theoryToggle').addEventListener('click', () => {
      state.theoryOpen = !state.theoryOpen;
      renderModuleView();
    });

    main.querySelectorAll('.ex-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.exerciseIdx = Number(btn.dataset.ex);
        renderModuleView();
      });
    });

    const container = document.getElementById('exerciseContainer');
    if (ex.type === 'order') renderOrderExercise(container, ex, mod);
    else if (ex.type === 'quiz') renderQuizExercise(container, ex, mod);
    else renderCodeExercise(container, ex, mod);
  }

  function renderNextButtonHtml() {
    const mods = getCurriculumWithCustom();
    const mod = mods[state.moduleIdx];
    const hasNextEx = state.exerciseIdx < mod.exercises.length - 1;
    const hasNextMod = state.moduleIdx < mods.length - 1;
    if (!hasNextEx && !hasNextMod) return '';
    return `<button class="btn success" id="nextBtn">${hasNextEx ? 'Siguiente ejercicio →' : 'Siguiente módulo →'}</button>`;
  }

  function bindNextButton() {
    const btn = document.getElementById('nextBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const mods = getCurriculumWithCustom();
      const mod = mods[state.moduleIdx];
      if (state.exerciseIdx < mod.exercises.length - 1) state.exerciseIdx++;
      else if (state.moduleIdx < mods.length - 1) {
        state.moduleIdx++;
        state.exerciseIdx = 0;
      }
      render();
    });
  }

  function renderOrderExercise(container, ex, mod) {
    if (!state.orderState[ex.id]) state.orderState[ex.id] = shuffleArray(ex.correctOrder);
    const items = state.orderState[ex.id];

    container.innerHTML = `
      <div class="ex-top">
        <div>
          <div class="ex-title">${escapeHtml(ex.title)}</div>
          <p class="exercise-prompt">${ex.prompt}</p>
        </div>
        <span class="xp-badge">+${ex.xp} XP</span>
      </div>

      <div class="steps-list" id="stepsList">
        ${items
          .map(
            (text, idx) => `
          <div class="step-item" draggable="true" data-idx="${idx}">
            <span class="step-idx">${idx + 1}</span>
            <span class="step-text">${escapeHtml(text)}</span>
            <div class="step-arrows">
              <button class="arrow-btn" data-dir="-1" data-idx="${idx}">↑</button>
              <button class="arrow-btn" data-dir="1" data-idx="${idx}">↓</button>
            </div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="actions-row">
        <button class="btn primary" id="checkOrderBtn">Verificar orden</button>
        <button class="btn" id="hintBtn">Ver pista</button>
        <button class="btn" id="shuffleBtn">Mezclar</button>
        ${renderNextButtonHtml()}
      </div>
      <div id="exFeedback"></div>
    `;

    const listEl = document.getElementById('stepsList');
    let dragFrom = null;
    listEl.querySelectorAll('.step-item').forEach((el) => {
      el.addEventListener('dragstart', () => {
        dragFrom = Number(el.dataset.idx);
        el.classList.add('dragging');
      });
      el.addEventListener('dragend', () => el.classList.remove('dragging'));
      el.addEventListener('dragover', (e) => e.preventDefault());
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        const dropTo = Number(el.dataset.idx);
        if (dragFrom === null || dragFrom === dropTo) return;
        const [moved] = items.splice(dragFrom, 1);
        items.splice(dropTo, 0, moved);
        renderOrderExercise(container, ex, mod);
      });
    });

    listEl.querySelectorAll('.arrow-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.idx);
        const target = i + Number(btn.dataset.dir);
        if (target < 0 || target >= items.length) return;
        [items[i], items[target]] = [items[target], items[i]];
        renderOrderExercise(container, ex, mod);
      });
    });

    document.getElementById('shuffleBtn').addEventListener('click', () => {
      state.orderState[ex.id] = shuffleArray(ex.correctOrder);
      renderOrderExercise(container, ex, mod);
    });

    document.getElementById('hintBtn').addEventListener('click', () => {
      document.getElementById('exFeedback').innerHTML = `<div class="feedback hint">Pista: ${escapeHtml(ex.hint)}</div>`;
    });

    document.getElementById('checkOrderBtn').addEventListener('click', async () => {
      let correctCount = 0;
      listEl.querySelectorAll('.step-item').forEach((el, idx) => {
        const ok = items[idx] === ex.correctOrder[idx];
        el.classList.toggle('correct', ok);
        el.classList.toggle('wrong', !ok);
        if (ok) correctCount++;
      });
      const passed = correctCount === ex.correctOrder.length;
      const fb = document.getElementById('exFeedback');
      try {
        await Store.saveSubmission({
          exercise_id: ex.id,
          module_id: mod.id,
          exercise_title: ex.title,
          code: items.map((s, i) => `${i + 1}. ${s}`).join('\n'),
          passed,
          score_text: `${correctCount}/${ex.correctOrder.length} pasos en orden`,
          xp_awarded: ex.xp,
        });
        await refreshUserData();
        syncTopXp();
        if (passed) {
          const tab = document.querySelector(`.ex-tab[data-ex="${state.exerciseIdx}"]`);
          if (tab) tab.classList.add('done');
        }
        fb.innerHTML = passed
          ? `<div class="feedback ok">¡Excelente! Algoritmo ordenado correctamente y guardado (+${ex.xp} XP).</div>`
          : `<div class="feedback err">${correctCount}/${ex.correctOrder.length} pasos correctos. Revisa los marcados en rojo.</div>`;
      } catch (err) {
        fb.innerHTML = `<div class="feedback err">Resultado: ${correctCount}/${ex.correctOrder.length}, pero no se pudo guardar: ${escapeHtml(err.message)}</div>`;
      }
    });

    bindNextButton();
  }

  function renderQuizExercise(container, ex, mod) {
    if (!state.quizAnswers[ex.id]) state.quizAnswers[ex.id] = {};
    const selected = state.quizAnswers[ex.id];

    container.innerHTML = `
      <div class="ex-top">
        <div>
          <div class="ex-title">${escapeHtml(ex.title)}</div>
          <p class="exercise-prompt">${ex.prompt}</p>
        </div>
        <span class="xp-badge">+${ex.xp} XP</span>
      </div>

      <div style="display:flex; flex-direction:column; gap:14px;">
        ${ex.questions
          .map(
            (q, qIdx) => `
          <div class="quiz-q">
            <div class="quiz-q-title">${qIdx + 1}. ${escapeHtml(q.q)}</div>
            <div class="quiz-options">
              ${q.options
                .map(
                  (opt, oIdx) => `
                <button class="quiz-opt ${selected[qIdx] === oIdx ? 'selected' : ''}" data-q="${qIdx}" data-o="${oIdx}">
                  ${escapeHtml(opt)}
                </button>
              `
                )
                .join('')}
            </div>
            <div class="quiz-exp-slot" data-q="${qIdx}"></div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="actions-row">
        <button class="btn primary" id="checkQuizBtn">Calificar respuestas</button>
        ${renderNextButtonHtml()}
      </div>
      <div id="exFeedback"></div>
    `;

    container.querySelectorAll('.quiz-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qIdx = Number(btn.dataset.q);
        selected[qIdx] = Number(btn.dataset.o);
        container.querySelectorAll(`.quiz-opt[data-q="${qIdx}"]`).forEach((b) => b.classList.remove('selected', 'correct', 'wrong'));
        btn.classList.add('selected');
      });
    });

    document.getElementById('checkQuizBtn').addEventListener('click', async () => {
      let score = 0;
      ex.questions.forEach((q, qIdx) => {
        const chosen = selected[qIdx];
        container.querySelectorAll(`.quiz-opt[data-q="${qIdx}"]`).forEach((b) => {
          const oIdx = Number(b.dataset.o);
          b.classList.remove('correct', 'wrong');
          if (oIdx === q.answer) b.classList.add('correct');
          else if (oIdx === chosen) b.classList.add('wrong');
        });
        if (chosen === q.answer) score++;
        container.querySelector(`.quiz-exp-slot[data-q="${qIdx}"]`).innerHTML = `<div class="quiz-exp">${escapeHtml(q.explanation)}</div>`;
      });
      const passed = score === ex.questions.length;
      const fb = document.getElementById('exFeedback');
      try {
        await Store.saveSubmission({
          exercise_id: ex.id,
          module_id: mod.id,
          exercise_title: ex.title,
          code: `Quiz: ${score}/${ex.questions.length} correctas`,
          passed,
          score_text: `${score}/${ex.questions.length} respuestas correctas`,
          xp_awarded: ex.xp,
        });
        await refreshUserData();
        syncTopXp();
        if (passed) {
          const tab = document.querySelector(`.ex-tab[data-ex="${state.exerciseIdx}"]`);
          if (tab) tab.classList.add('done');
        }
        fb.innerHTML = passed
          ? `<div class="feedback ok">¡Perfecto! ${score}/${ex.questions.length} correctas y guardado (+${ex.xp} XP).</div>`
          : `<div class="feedback err">Obtuviste ${score}/${ex.questions.length}. Revisa las explicaciones e intenta de nuevo.</div>`;
      } catch (err) {
        fb.innerHTML = `<div class="feedback err">Obtuviste ${score}/${ex.questions.length}, pero no se pudo guardar: ${escapeHtml(err.message)}</div>`;
      }
    });

    bindNextButton();
  }

  function renderCodeExercise(container, ex, mod) {
    const currentCode = state.savedCode[ex.id] !== undefined ? state.savedCode[ex.id] : ex.starterCode;

    container.innerHTML = `
      <div class="ex-top">
        <div>
          <div class="ex-title">${escapeHtml(ex.title)}</div>
          <p class="exercise-prompt">${ex.prompt}</p>
        </div>
        <span class="xp-badge">+${ex.xp} XP</span>
      </div>

      ${
        Array.isArray(ex.tests) && ex.tests.length > 0
          ? `<div class="ex-mode-note">
               <span>Este ejercicio evalúa pruebas de <strong>${escapeHtml(ex.title)}</strong>. ¿Quieres probar tu propio pseudocódigo libre?</span>
               <button class="btn sm" id="goSandboxFromExBtn">Ir a Laboratorio Libre →</button>
             </div>`
          : ''
      }

      <div class="code-workspace">
        <div class="editor-wrap">
          <div class="editor-bar"><span>algoritmo.psc</span><span>Pseudocódigo en español</span></div>
          <textarea class="code-textarea" id="codeEditor" spellcheck="false">${escapeHtml(currentCode)}</textarea>
        </div>
        <div class="io-panel">
          <div class="io-box">
            <div class="io-label">Entradas para LEER (una por línea)</div>
            <textarea class="input-area" id="sampleInput" spellcheck="false">${escapeHtml(ex.sampleInput || '')}</textarea>
          </div>
          <div class="io-box" style="flex:1;">
            <div class="io-label">Salida en consola</div>
            <div class="console-out" id="consoleOut">Presiona "Ejecutar" o "Evaluar algoritmo"...</div>
          </div>
        </div>
      </div>

      <div class="actions-row">
        <button class="btn" id="runBtn">▶ Ejecutar</button>
        <button class="btn primary" id="testBtn">✓ Evaluar algoritmo</button>
        ${ex.hint ? '<button class="btn" id="hintBtn">Ver pista</button>' : ''}
        ${ex.solution ? '<button class="btn" id="solBtn">Ver solución</button>' : ''}
        <button class="btn" id="resetCodeBtn">Restaurar</button>
        ${renderNextButtonHtml()}
      </div>
      <div id="exFeedback"></div>
      <div id="testsResult"></div>
    `;

    const editor = document.getElementById('codeEditor');
    const inputEl = document.getElementById('sampleInput');
    const consoleOut = document.getElementById('consoleOut');
    const fb = document.getElementById('exFeedback');
    const testsResult = document.getElementById('testsResult');

    attachTabSupport(editor);
    editor.addEventListener('input', () => (state.savedCode[ex.id] = editor.value));

    document.getElementById('goSandboxFromExBtn')?.addEventListener('click', () => {
      state.view = 'sandbox';
      render();
    });

    document.getElementById('runBtn').addEventListener('click', () => {
      const inputs = inputEl.value.trim() === '' ? [] : inputEl.value.replace(/\r\n/g, '\n').split('\n');
      try {
        const res = window.PseudocodeEngine.run(editor.value, inputs, { promptMissing: true });
        if (res.collectedInputs && res.collectedInputs.length > 0) {
          inputEl.value = inputs.concat(res.collectedInputs).join('\n');
        }
        consoleOut.classList.remove('error');
        consoleOut.textContent = res.output.length ? res.output.join('\n') : '(El programa terminó sin imprimir nada)';
      } catch (err) {
        consoleOut.classList.add('error');
        consoleOut.textContent = 'Error: ' + err.message;
      }
    });

    document.getElementById('testBtn').addEventListener('click', async () => {
      const tests = Array.isArray(ex.tests) ? ex.tests : [];
      let passedCount = 0;
      let rows = [];
      let allPass = false;
      const normLine = (s) => String(s).trim().replace(/\s+/g, ' ').toLowerCase();

      if (tests.length > 0) {
        rows = tests.map((t) => {
          try {
            const res = window.PseudocodeEngine.run(editor.value, t.inputs || []);
            const got = res.output.map((s) => s.trim());
            const exp = (t.expected || []).map((s) => s.trim());
            const pass = got.length === exp.length && got.every((v, i) => normLine(v) === normLine(exp[i]));
            if (pass) passedCount++;
            return { name: t.name, inputs: (t.inputs || []).join(', '), expected: exp.join('\n'), actual: got.join('\n') || '(vacío)', pass };
          } catch (err) {
            return { name: t.name, inputs: (t.inputs || []).join(', '), expected: (t.expected || []).join('\n'), actual: 'Error: ' + err.message, pass: false };
          }
        });
        allPass = passedCount === tests.length;
      } else {
        const inputs = inputEl.value.trim() === '' ? [] : inputEl.value.replace(/\r\n/g, '\n').split('\n');
        const diag = evaluateFreeAlgorithm(editor.value, inputs, { promptMissing: true });
        if (diag.collectedInputs && diag.collectedInputs.length > 0) {
          inputEl.value = inputs.concat(diag.collectedInputs).join('\n');
        }
        passedCount = diag.passedCount;
        allPass = diag.allPass;
        rows = diag.checks.map((c) => ({
          name: c.name,
          inputs: inputs.join(', ') || '—',
          expected: 'Cumplir criterio',
          actual: c.detail,
          pass: c.pass,
        }));
      }

      const totalTests = tests.length > 0 ? tests.length : rows.length;
      testsResult.innerHTML = `
        <table class="tests-table">
          <thead><tr><th>Prueba</th><th>Entrada</th><th>Esperado</th><th>Tu salida</th><th>Estado</th></tr></thead>
          <tbody>
            ${rows
              .map(
                (r) => `
              <tr>
                <td>${escapeHtml(r.name)}</td>
                <td><code>${escapeHtml(r.inputs)}</code></td>
                <td><code>${escapeHtml(r.expected)}</code></td>
                <td><code>${escapeHtml(r.actual)}</code></td>
                <td class="${r.pass ? 'status-pass' : 'status-fail'}">${r.pass ? 'Pasó ✓' : 'Falló ✗'}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      `;

      let saveErr = '';
      try {
        await Store.saveSubmission({
          exercise_id: ex.id,
          module_id: mod.id,
          exercise_title: ex.title,
          code: editor.value,
          passed: allPass,
          score_text: `${passedCount}/${totalTests} pruebas aprobadas`,
          xp_awarded: ex.xp,
        });
        await refreshUserData();
        const topXp = document.querySelector('.topbar-xp');
        if (topXp) topXp.textContent = `${computeStats().xp} XP`;
      } catch (err) {
        saveErr = err.message || 'No se pudo guardar en la base de datos.';
      }

      if (saveErr) {
        fb.innerHTML = `<div class="feedback err">Evaluación lista (${passedCount}/${totalTests}), pero hubo un problema al guardar: ${escapeHtml(saveErr)}</div>`;
      } else {
        fb.innerHTML = allPass
          ? `<div class="feedback ok">¡Algoritmo correcto! ${passedCount}/${totalTests} pruebas aprobadas y entrega guardada (+${ex.xp} XP).</div>`
          : `<div class="feedback err">Aprobaron ${passedCount}/${totalTests} pruebas. Revisa la tabla y ajusta tu algoritmo.</div>`;
      }
    });

    document.getElementById('hintBtn')?.addEventListener('click', () => {
      fb.innerHTML = `<div class="feedback hint">Pista: ${escapeHtml(ex.hint)}</div>`;
    });
    document.getElementById('solBtn')?.addEventListener('click', () => {
      editor.value = ex.solution;
      state.savedCode[ex.id] = ex.solution;
      fb.innerHTML = `<div class="feedback hint">Solución cargada. Estúdiala y presiona "Evaluar algoritmo".</div>`;
    });
    document.getElementById('resetCodeBtn').addEventListener('click', () => {
      editor.value = ex.starterCode;
      state.savedCode[ex.id] = ex.starterCode;
      fb.innerHTML = '';
      testsResult.innerHTML = '';
    });

    bindNextButton();
  }

  /* ==================== FLOWCHART EDITOR VIEW ==================== */
  function renderDiagramsView() {
    const main = document.getElementById('mainContent');
    const selectedNode = state.fcNodes.find((n) => n.id === state.fcSelectedId) || null;

    main.innerHTML = `
      <div class="module-header">
        <div>
          <span class="module-pill">Constructor Visual</span>
          <h1>Editor de Diagramas de Flujo</h1>
          <p class="lead">Agrega símbolos, arrástralos en el lienzo, conecta flechas y valida automáticamente si tu diagrama está bien estructurado.</p>
        </div>
      </div>

      <div class="template-chips">
        <button class="btn sm primary" id="fcNewBlankBtn">✦ Nuevo en blanco</button>
        ${FC.TEMPLATES.map((t, i) => `<button class="btn sm" data-fctpl="${i}">Plantilla: ${escapeHtml(t.name)}</button>`).join('')}
      </div>

      <div class="fc-layout">
        <div class="fc-canvas-wrap">
          <div class="fc-toolbar">
            <input class="input-field" id="fcTitleInput" value="${escapeHtml(state.fcTitle)}" placeholder="Título del diagrama" style="max-width:240px; padding:7px 10px;" />
            <button class="btn sm" data-add="start">+ Inicio</button>
            <button class="btn sm" data-add="io">+ Entrada/Salida</button>
            <button class="btn sm" data-add="process">+ Proceso</button>
            <button class="btn sm" data-add="decision">+ Decisión</button>
            <button class="btn sm" data-add="end">+ Fin</button>
            <button class="btn sm ${state.fcConnectMode ? 'primary' : ''}" id="fcConnectBtn">
              ${state.fcConnectMode ? 'Conectando (clic origen → destino)' : '↗ Conectar flecha'}
            </button>
          </div>

          ${
            state.fcConnectMode
              ? `<div class="feedback hint" style="padding:8px 12px; font-size:13px;">
                   ${
                     state.fcConnectFrom
                       ? 'Ahora haz clic en el nodo de DESTINO para crear la flecha. '
                       : 'Haz clic en el nodo de ORIGEN. '
                   }
                   Etiqueta de flecha:
                   <select id="fcEdgeLabelSel" class="select-field" style="width:auto; display:inline-block; padding:4px 8px; margin-left:6px;">
                     <option value="" ${state.fcConnectLabel === '' ? 'selected' : ''}>Sin etiqueta</option>
                     <option value="Sí" ${state.fcConnectLabel === 'Sí' ? 'selected' : ''}>Sí</option>
                     <option value="No" ${state.fcConnectLabel === 'No' ? 'selected' : ''}>No</option>
                   </select>
                 </div>`
              : ''
          }

          <div id="fcSvgHost">
            ${FC.renderSvgMarkup(state.fcNodes, state.fcEdges, {
              selectedId: state.fcSelectedId,
              connectFrom: state.fcConnectFrom,
              interactive: true,
            })}
          </div>

          <div class="actions-row">
            <button class="btn primary" id="fcValidateBtn">✓ Validar diagrama</button>
            <button class="btn success" id="fcSaveBtn">Guardar en mi cuenta</button>
            <button class="btn" id="fcToCodeBtn">Convertir a Pseudocódigo</button>
            <button class="btn" id="fcExportBtn">Descargar SVG</button>
          </div>

          ${
            state.fcValidation
              ? `<div class="feedback ${state.fcValidation.ok ? 'ok' : 'err'}">
                   ${escapeHtml(state.fcValidation.summary)}
                   ${
                     state.fcValidation.errors.length
                       ? `<ul style="margin-top:6px; padding-left:18px;">${state.fcValidation.errors
                           .map((e) => `<li>${escapeHtml(e)}</li>`)
                           .join('')}</ul>`
                       : ''
                   }
                 </div>`
              : ''
          }
          ${state.fcStatusMsg ? `<div class="feedback ${state.fcStatusMsg.startsWith('Error') ? 'err' : 'ok'}">${escapeHtml(state.fcStatusMsg)}</div>` : ''}
          ${
            state.fcGeneratedCode
              ? `<div class="io-box">
                   <div style="display:flex; justify-content:space-between; align-items:center;">
                     <span class="io-label">Pseudocódigo generado desde el diagrama</span>
                     <button class="btn sm primary" id="sendToSandboxBtn">Abrir en Laboratorio ▶</button>
                   </div>
                   <pre class="sub-code">${escapeHtml(state.fcGeneratedCode)}</pre>
                 </div>`
              : ''
          }
        </div>

        <aside class="fc-inspector">
          <div>
            <h3 style="font-size:15px; margin-bottom:6px;">Propiedades del nodo</h3>
            ${
              selectedNode
                ? `
              <div class="form-group" style="margin-bottom:10px;">
                <label>Texto del bloque</label>
                <input class="input-field" id="fcNodeLabel" value="${escapeHtml(selectedNode.label)}" />
              </div>
              <div class="actions-row">
                <button class="btn sm danger" id="fcDeleteNode">Eliminar nodo</button>
              </div>
            `
                : `<p style="font-size:13px; color:var(--muted);">Haz clic en un nodo para editar su texto o arrástralo para moverlo. Haz clic en una flecha para borrarla.</p>`
            }
          </div>

          <div style="border-top:1px solid var(--border); padding-top:12px;">
            <h3 style="font-size:15px; margin-bottom:8px;">Mis diagramas guardados (${state.diagrams.length})</h3>
            ${
              state.diagrams.length === 0
                ? `<p style="font-size:13px; color:var(--muted);">Aún no guardas diagramas.</p>`
                : `<div style="display:flex; flex-direction:column; gap:8px;">
                    ${state.diagrams
                      .map(
                        (d) => `
                      <div class="sub-card" style="padding:10px 12px; gap:6px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                          <strong style="font-size:13.5px;">${escapeHtml(d.title)}</strong>
                          <span class="${d.validation_ok ? 'status-pass' : 'status-fail'}" style="font-size:11.5px;">
                            ${d.validation_ok ? 'Válido ✓' : 'Por revisar'}
                          </span>
                        </div>
                        ${
                          d.teacher_feedback
                            ? `<div style="font-size:12px; color:#a5b4fc;">Profe: ${escapeHtml(d.teacher_feedback)}</div>`
                            : ''
                        }
                        <div class="actions-row">
                          <button class="btn sm" data-loaddiag="${d.id}">Cargar</button>
                          <button class="btn sm danger" data-deldiag="${d.id}">Borrar</button>
                        </div>
                      </div>
                    `
                      )
                      .join('')}
                  </div>`
            }
          </div>
        </aside>
      </div>
    `;

    // Bindings
    document.getElementById('fcTitleInput').addEventListener('input', (e) => (state.fcTitle = e.target.value));
    document.getElementById('fcEdgeLabelSel')?.addEventListener('change', (e) => (state.fcConnectLabel = e.target.value));

    document.getElementById('fcNewBlankBtn').addEventListener('click', () => {
      state.fcId = null;
      state.fcTitle = 'Mi diagrama nuevo';
      state.fcNodes = [
        { id: 'n1', type: 'start', label: 'INICIO', x: 260, y: 40 },
        { id: 'n2', type: 'end', label: 'FIN', x: 260, y: 360 },
      ];
      state.fcEdges = [];
      state.fcSelectedId = null;
      state.fcValidation = null;
      state.fcGeneratedCode = '';
      state.fcStatusMsg = '';
      renderDiagramsView();
    });

    main.querySelectorAll('[data-fctpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tpl = FC.TEMPLATES[Number(btn.dataset.fctpl)];
        state.fcId = null;
        state.fcTitle = tpl.title;
        state.fcNodes = JSON.parse(JSON.stringify(tpl.nodes));
        state.fcEdges = JSON.parse(JSON.stringify(tpl.edges));
        state.fcSelectedId = null;
        state.fcValidation = null;
        state.fcGeneratedCode = '';
        state.fcStatusMsg = '';
        renderDiagramsView();
      });
    });

    main.querySelectorAll('[data-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.add;
        const labels = {
          start: 'INICIO',
          end: 'FIN',
          io: 'LEER dato',
          process: 'x <- x + 1',
          decision: 'x > 0',
        };
        const id = 'n' + Date.now().toString(36).slice(-4);
        const offset = (state.fcNodes.length % 5) * 28;
        state.fcNodes.push({ id, type, label: labels[type], x: 260 + offset, y: 120 + offset });
        state.fcSelectedId = id;
        state.fcValidation = null;
        renderDiagramsView();
      });
    });

    document.getElementById('fcConnectBtn').addEventListener('click', () => {
      state.fcConnectMode = !state.fcConnectMode;
      state.fcConnectFrom = null;
      renderDiagramsView();
    });

    document.getElementById('fcNodeLabel')?.addEventListener('input', (e) => {
      if (selectedNode) {
        selectedNode.label = e.target.value;
        document.getElementById('fcSvgHost').innerHTML = FC.renderSvgMarkup(state.fcNodes, state.fcEdges, {
          selectedId: state.fcSelectedId,
          connectFrom: state.fcConnectFrom,
          interactive: true,
        });
        bindSvgInteractions();
      }
    });

    document.getElementById('fcDeleteNode')?.addEventListener('click', () => {
      if (!state.fcSelectedId) return;
      state.fcNodes = state.fcNodes.filter((n) => n.id !== state.fcSelectedId);
      state.fcEdges = state.fcEdges.filter((e) => e.from !== state.fcSelectedId && e.to !== state.fcSelectedId);
      state.fcSelectedId = null;
      renderDiagramsView();
    });

    document.getElementById('fcValidateBtn').addEventListener('click', () => {
      state.fcValidation = FC.validateFlowchart(state.fcNodes, state.fcEdges);
      state.fcStatusMsg = '';
      renderDiagramsView();
    });

    document.getElementById('fcSaveBtn').addEventListener('click', async () => {
      const val = FC.validateFlowchart(state.fcNodes, state.fcEdges);
      state.fcValidation = val;
      try {
        const res = await Store.saveDiagram({
          id: state.fcId,
          title: (state.fcTitle || '').trim() || 'Mi diagrama',
          nodes: state.fcNodes,
          edges: state.fcEdges,
          validation_ok: val.ok,
          validation_summary: val.summary,
        });
        state.fcId = res.id;
        state.fcStatusMsg = 'Diagrama guardado correctamente en tu cuenta.';
        await refreshUserData();
      } catch (err) {
        state.fcStatusMsg = `Error al guardar: ${err.message}`;
      }
      renderDiagramsView();
    });

    document.getElementById('fcToCodeBtn').addEventListener('click', () => {
      state.fcGeneratedCode = FC.flowchartToPseudocode(state.fcNodes, state.fcEdges);
      renderDiagramsView();
    });

    document.getElementById('sendToSandboxBtn')?.addEventListener('click', () => {
      state.sandboxTitle = (state.fcTitle || '').trim() || 'Diagrama convertido';
      state.sandboxCode = state.fcGeneratedCode;
      state.sandboxInput = '';
      state.sandboxOutput = '';
      state.sandboxError = false;
      state.sandboxEvalHtml = '';
      state.view = 'sandbox';
      render();
    });

    document.getElementById('fcExportBtn').addEventListener('click', () => {
      const svg = FC.renderSvgMarkup(state.fcNodes, state.fcEdges, { interactive: false });
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = (state.fcTitle || 'diagrama').toLowerCase().replace(/\s+/g, '_') + '.svg';
      a.click();
      URL.revokeObjectURL(url);
    });

    main.querySelectorAll('[data-loaddiag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = state.diagrams.find((x) => x.id === Number(btn.dataset.loaddiag));
        if (!d) return;
        state.fcId = d.id;
        state.fcTitle = d.title;
        state.fcNodes = JSON.parse(d.nodes_json);
        state.fcEdges = JSON.parse(d.edges_json);
        state.fcSelectedId = null;
        state.fcValidation = null;
        state.fcStatusMsg = '';
        renderDiagramsView();
      });
    });

    main.querySelectorAll('[data-deldiag]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.deldiag);
        try {
          await Store.deleteDiagram(id);
          if (state.fcId === id) state.fcId = null;
          state.fcStatusMsg = 'Diagrama eliminado.';
          await refreshUserData();
        } catch (err) {
          state.fcStatusMsg = `Error al eliminar: ${err.message}`;
        }
        renderDiagramsView();
      });
    });

    bindSvgInteractions();
  }

  function bindSvgInteractions() {
    const svg = document.querySelector('#fcSvgHost svg');
    if (!svg) return;
    svg.style.touchAction = 'none';

    function svgPoint(evt) {
      const liveSvg = document.querySelector('#fcSvgHost svg') || svg;
      const rect = liveSvg.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 0, y: 0 };
      return {
        x: ((evt.clientX - rect.left) / rect.width) * 720,
        y: ((evt.clientY - rect.top) / rect.height) * 560,
      };
    }

    // Delete edge on click
    svg.querySelectorAll('.fc-edge').forEach((g) => {
      g.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(g.dataset.edge);
        state.fcEdges.splice(idx, 1);
        renderDiagramsView();
      });
    });

    // Drag or connect nodes (works on mouse + touch via Pointer Events)
    svg.querySelectorAll('.fc-node').forEach((g) => {
      g.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        const id = g.dataset.id;

        if (state.fcConnectMode) {
          if (!state.fcConnectFrom) {
            state.fcConnectFrom = id;
            const src = state.fcNodes.find((n) => n.id === id);
            if (src && src.type === 'decision' && !state.fcConnectLabel) {
              state.fcConnectLabel = 'Sí';
            }
            renderDiagramsView();
          } else if (state.fcConnectFrom !== id) {
            const exists = state.fcEdges.some((ed) => ed.from === state.fcConnectFrom && ed.to === id);
            if (!exists) {
              state.fcEdges.push({ from: state.fcConnectFrom, to: id, label: state.fcConnectLabel });
            }
            state.fcConnectFrom = null;
            renderDiagramsView();
          }
          return;
        }

        state.fcSelectedId = id;
        const node = state.fcNodes.find((n) => n.id === id);
        if (!node) return;
        const startPt = svgPoint(e);
        const origX = node.x;
        const origY = node.y;

        function onMove(ev) {
          const pt = svgPoint(ev);
          const dx = pt.x - startPt.x;
          const dy = pt.y - startPt.y;
          node.x = Math.max(8, Math.min(720 - FC.NODE_W - 8, Math.round(origX + dx)));
          node.y = Math.max(8, Math.min(560 - FC.NODE_H - 8, Math.round(origY + dy)));
          const host = document.getElementById('fcSvgHost');
          if (host) {
            host.innerHTML = FC.renderSvgMarkup(state.fcNodes, state.fcEdges, {
              selectedId: state.fcSelectedId,
              connectFrom: state.fcConnectFrom,
              interactive: true,
            });
            const newSvg = host.querySelector('svg');
            if (newSvg) newSvg.style.touchAction = 'none';
          }
        }

        function onUp() {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          renderDiagramsView();
        }

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      });
    });
  }

  /* ==================== FREE ALGORITHM EVALUATOR ==================== */
  function evaluateFreeAlgorithm(code, inputs, options = {}) {
    const clean = (code || '').trim();
    const upper = clean.toUpperCase();
    const lines = clean
      .split(/\r?\n/)
      .map((l) => l.replace(/\/\/.*$/, '').trim())
      .filter(Boolean);

    const hasStartEnd =
      (/\bINICIO\b/.test(upper) && /\bFIN\b/.test(upper)) ||
      (/\bALGORITMO\b/.test(upper) && /\bFIN[\s_]*ALGORITMO\b/.test(upper)) ||
      (/\bPROCESO\b/.test(upper) && /\bFIN[\s_]*PROCESO\b/.test(upper));

    const hasLogic =
      /\b(LEER|DEFINIR|SI|PARA|MIENTRAS|FUNCION)\b/.test(upper) ||
      lines.some((l) => /<-|=/.test(l));

    let runOk = false;
    let runDetail = '';
    let outputLines = [];
    let collectedInputs = [];
    if (!clean) {
      runDetail = 'El editor está vacío.';
    } else {
      try {
        const res = window.PseudocodeEngine.run(clean, inputs, options);
        runOk = true;
        outputLines = res.output || [];
        collectedInputs = res.collectedInputs || [];
        runDetail = `Ejecutado correctamente en ${res.steps || 1} pasos sin errores.`;
      } catch (err) {
        runOk = false;
        runDetail = 'Error: ' + err.message;
      }
    }

    const hasOutput = runOk && outputLines.length > 0;
    const checks = [
      {
        name: 'Estructura INICIO / FIN',
        pass: hasStartEnd,
        detail: hasStartEnd
          ? 'Contiene bloque de inicio y fin bien delimitado.'
          : 'Agrega INICIO al comienzo y FIN al terminar tu algoritmo.',
      },
      {
        name: 'Instrucciones y lógica',
        pass: hasLogic && lines.length >= 3,
        detail:
          hasLogic && lines.length >= 3
            ? `Contiene ${lines.length} líneas con variables, entradas o estructuras de control.`
            : 'Agrega al menos una variable, lectura (LEER) o estructura (SI/PARA/MIENTRAS).',
      },
      {
        name: 'Sintaxis y ejecución sin errores',
        pass: runOk,
        detail: runDetail,
      },
      {
        name: 'Salida visible en consola',
        pass: hasOutput,
        detail: hasOutput
          ? `Imprimió ${outputLines.length} línea(s): ${outputLines.slice(0, 2).join(' | ')}`
          : 'Usa ESCRIBIR para mostrar el resultado de tu algoritmo.',
      },
    ];

    const passedCount = checks.filter((c) => c.pass).length;
    return {
      checks,
      passedCount,
      total: checks.length,
      allPass: passedCount === checks.length,
      outputLines,
      collectedInputs,
      runOk,
      runDetail,
    };
  }

  /* ==================== SANDBOX VIEW ==================== */
  function renderSandboxView() {
    const main = document.getElementById('mainContent');
    main.innerHTML = `
      <div class="module-header">
        <div>
          <span class="module-pill">Laboratorio Libre</span>
          <h1>Crea y Evalúa tus Propios Algoritmos</h1>
          <p class="lead">Escribe tu propio algoritmo en pseudocódigo, ejecútalo, evalúa su estructura y guárdalo para que el profesor lo revise.</p>
        </div>
      </div>

      <section class="exercise-card">
        <div class="template-chips">
          <button class="btn sm primary" id="sbNewBlankBtn">✦ Nuevo en blanco</button>
          ${window.SANDBOX_TEMPLATES.map((t, i) => `<button class="btn sm" data-tpl="${i}">Ejemplo: ${escapeHtml(t.name)}</button>`).join('')}
        </div>

        <div class="form-group" style="margin-bottom:14px;">
          <label for="sbTitle" style="font-size:13px; color:var(--muted); display:block; margin-bottom:6px;">Título de tu algoritmo</label>
          <input type="text" id="sbTitle" class="input-field" value="${escapeHtml(state.sandboxTitle)}" placeholder="Ej. Calculadora de promedio, Área del círculo..." style="width:100%; max-width:460px;">
        </div>

        <div class="code-workspace">
          <div class="editor-wrap">
            <div class="editor-bar"><span>laboratorio.psc</span><span>SI, PARA, MIENTRAS, FUNCION</span></div>
            <textarea class="code-textarea" id="sbEditor" spellcheck="false" style="min-height:330px;">${escapeHtml(state.sandboxCode)}</textarea>
          </div>
          <div class="io-panel">
            <div class="io-box">
              <div class="io-label">Entradas para LEER (una por línea)</div>
              <textarea class="input-area" id="sbInput" spellcheck="false">${escapeHtml(state.sandboxInput)}</textarea>
            </div>
            <div class="io-box" style="flex:1;">
              <div class="io-label">Consola</div>
              <div class="console-out ${state.sandboxError ? 'error' : ''}" id="sbConsole">${escapeHtml(
      state.sandboxOutput || 'Presiona "Ejecutar" o "Evaluar y guardar algoritmo"...'
    )}</div>
            </div>
          </div>
        </div>

        <div class="actions-row">
          <button class="btn" id="sbRunBtn">▶ Ejecutar algoritmo</button>
          <button class="btn primary" id="sbEvalBtn">✓ Evaluar y guardar algoritmo</button>
          <button class="btn" id="sbClearBtn">Limpiar consola</button>
        </div>
        <div id="sbEvalResult">${state.sandboxEvalHtml || ''}</div>
      </section>
    `;

    const titleEl = document.getElementById('sbTitle');
    const ed = document.getElementById('sbEditor');
    const inp = document.getElementById('sbInput');
    const out = document.getElementById('sbConsole');
    const evalBox = document.getElementById('sbEvalResult');
    attachTabSupport(ed);
    titleEl.addEventListener('input', () => (state.sandboxTitle = titleEl.value));
    ed.addEventListener('input', () => (state.sandboxCode = ed.value));
    inp.addEventListener('input', () => (state.sandboxInput = inp.value));

    document.getElementById('sbNewBlankBtn').addEventListener('click', () => {
      state.sandboxTitle = 'Mi algoritmo libre';
      state.sandboxCode = 'INICIO\n  \nFIN';
      state.sandboxInput = '';
      state.sandboxOutput = '';
      state.sandboxError = false;
      state.sandboxEvalHtml = '';
      renderSandboxView();
    });

    main.querySelectorAll('[data-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tpl = window.SANDBOX_TEMPLATES[Number(btn.dataset.tpl)];
        state.sandboxTitle = tpl.name;
        state.sandboxCode = tpl.code;
        state.sandboxInput = tpl.input;
        state.sandboxOutput = '';
        state.sandboxError = false;
        state.sandboxEvalHtml = '';
        renderSandboxView();
      });
    });

    document.getElementById('sbRunBtn').addEventListener('click', () => {
      const inputs = inp.value.trim() === '' ? [] : inp.value.replace(/\r\n/g, '\n').split('\n');
      try {
        const res = window.PseudocodeEngine.run(ed.value, inputs, { promptMissing: true });
        if (res.collectedInputs && res.collectedInputs.length > 0) {
          const allInputs = inputs.concat(res.collectedInputs);
          inp.value = allInputs.join('\n');
          state.sandboxInput = inp.value;
        }
        state.sandboxError = false;
        state.sandboxOutput = res.output.length ? res.output.join('\n') : '(El programa terminó sin imprimir nada)';
      } catch (err) {
        state.sandboxError = true;
        state.sandboxOutput = 'Error: ' + err.message;
      }
      out.classList.toggle('error', state.sandboxError);
      out.textContent = state.sandboxOutput;
    });

    document.getElementById('sbEvalBtn').addEventListener('click', async () => {
      const title = (titleEl.value || '').trim() || 'Mi algoritmo libre';
      const inputs = inp.value.trim() === '' ? [] : inp.value.replace(/\r\n/g, '\n').split('\n');
      const diag = evaluateFreeAlgorithm(ed.value, inputs, { promptMissing: true });
      if (diag.collectedInputs && diag.collectedInputs.length > 0) {
        const allInputs = inputs.concat(diag.collectedInputs);
        inp.value = allInputs.join('\n');
        state.sandboxInput = inp.value;
      }

      state.sandboxError = !diag.runOk;
      state.sandboxOutput = diag.runOk
        ? diag.outputLines.length
          ? diag.outputLines.join('\n')
          : '(El programa terminó sin imprimir nada)'
        : diag.runDetail;
      out.classList.toggle('error', state.sandboxError);
      out.textContent = state.sandboxOutput;

      const slug =
        title
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 32) || 'algoritmo';

      let saveMsg = '';
      try {
        await Store.saveSubmission({
          exercise_id: `libre-${slug}`,
          module_id: 'sandbox',
          exercise_title: `Libre: ${title}`,
          code: ed.value,
          passed: diag.allPass,
          score_text: `${diag.passedCount}/${diag.total} criterios aprobados`,
          xp_awarded: diag.allPass ? 40 : 0,
        });
        await refreshUserData();
        const topXp = document.querySelector('.topbar-xp');
        if (topXp) topXp.textContent = `${computeStats().xp} XP`;
        saveMsg = ' Guardado en tu historial y visible para el profesor.';
      } catch (err) {
        saveMsg = ` (No se pudo guardar: ${err.message})`;
      }

      const html = `
        <div class="feedback ${diag.allPass ? 'ok' : 'err'}" style="margin-top:14px;">
          ${
            diag.allPass
              ? `¡Algoritmo válido! ${diag.passedCount}/${diag.total} criterios aprobados (+40 XP).${escapeHtml(saveMsg)}`
              : `Aprobó ${diag.passedCount}/${diag.total} criterios. Revisa las observaciones abajo.${escapeHtml(saveMsg)}`
          }
        </div>
        <table class="tests-table" style="margin-top:10px;">
          <thead><tr><th>Criterio de evaluación</th><th>Resultado</th><th>Detalle</th></tr></thead>
          <tbody>
            ${diag.checks
              .map(
                (c) => `
              <tr>
                <td>${escapeHtml(c.name)}</td>
                <td class="${c.pass ? 'status-pass' : 'status-fail'}">${c.pass ? 'Correcto ✓' : 'Revisar ✗'}</td>
                <td>${escapeHtml(c.detail)}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      `;
      state.sandboxEvalHtml = html;
      evalBox.innerHTML = html;
    });

    document.getElementById('sbClearBtn').addEventListener('click', () => {
      state.sandboxOutput = '';
      state.sandboxError = false;
      state.sandboxEvalHtml = '';
      out.classList.remove('error');
      out.textContent = '';
      evalBox.innerHTML = '';
    });
  }

  /* ==================== MY SUBMISSIONS VIEW ==================== */
  function renderMySubmissionsView() {
    const main = document.getElementById('mainContent');
    const { total, done, xp } = computeStats();
    main.innerHTML = `
      <div class="module-header">
        <div>
          <span class="module-pill">Mi Historial</span>
          <h1>Mis Entregas y Retroalimentación</h1>
          <p class="lead">Consulta tus algoritmos evaluados, diagramas guardados y comentarios del profesor.</p>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-val">${done}/${total}</div><div class="kpi-lbl">Ejercicios aprobados</div></div>
        <div class="kpi-card"><div class="kpi-val" style="color:var(--amber)">${xp} XP</div><div class="kpi-lbl">Puntos acumulados</div></div>
        <div class="kpi-card"><div class="kpi-val" style="color:var(--green)">${state.diagrams.length}</div><div class="kpi-lbl">Diagramas creados</div></div>
        <div class="kpi-card"><div class="kpi-val">${state.submissions.filter((s) => s.teacher_feedback).length}</div><div class="kpi-lbl">Comentarios recibidos</div></div>
      </div>

      <section class="exercise-card">
        <h3 style="font-size:17px;">Algoritmos enviados</h3>
        ${
          state.submissions.length === 0
            ? `<p style="color:var(--muted);">Aún no has evaluado ningún ejercicio. Ve a Módulos de Práctica o al Laboratorio Libre para empezar.</p>`
            : state.submissions
                .map(
                  (s) => `
              <div class="sub-card">
                <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                  <div>
                    <strong>${escapeHtml(s.exercise_title)}</strong>
                    <span style="color:var(--muted); font-size:12px;"> ${escapeHtml(formatDate(s.updated_at))}</span>
                  </div>
                  <span class="${s.passed ? 'status-pass' : 'status-fail'}">${s.passed ? 'Aprobado ✓' : 'En progreso'} • ${escapeHtml(s.score_text)}</span>
                </div>
                <pre class="sub-code">${escapeHtml(s.code)}</pre>
                ${
                  s.teacher_feedback
                    ? `<div class="feedback-banner"><strong>Profesor:</strong> ${escapeHtml(s.teacher_feedback)}</div>`
                    : ''
                }
                <div class="actions-row" style="margin-top:0;">
                  <button class="btn sm" data-opensub="${escapeHtml(s.exercise_id)}">${s.module_id === 'sandbox' ? 'Abrir en Laboratorio' : 'Ir al ejercicio'} →</button>
                </div>
              </div>
            `
                )
                .join('')
        }
      </section>

      <section class="exercise-card">
        <h3 style="font-size:17px;">Mis diagramas</h3>
        ${
          state.diagrams.length === 0
            ? `<p style="color:var(--muted);">Aún no guardas diagramas. Ve a Diagramas de Flujo para crear uno.</p>`
            : state.diagrams
                .map(
                  (d) => `
              <div class="sub-card">
                <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                  <div>
                    <strong>${escapeHtml(d.title)}</strong>
                    <span style="color:var(--muted); font-size:12px;"> ${escapeHtml(formatDate(d.updated_at))}</span>
                  </div>
                  <span class="${d.validation_ok ? 'status-pass' : 'status-fail'}">${d.validation_ok ? 'Válido ✓' : 'Por revisar'}</span>
                </div>
                <div style="font-size:13px; color:var(--muted);">${escapeHtml(d.validation_summary || '')}</div>
                ${
                  d.teacher_feedback
                    ? `<div class="feedback-banner"><strong>Profesor:</strong> ${escapeHtml(d.teacher_feedback)}</div>`
                    : ''
                }
                <div class="actions-row" style="margin-top:0;">
                  <button class="btn sm" data-opendiag="${d.id}">Abrir en el editor →</button>
                </div>
              </div>
            `
                )
                .join('')
        }
      </section>
    `;

    main.querySelectorAll('[data-opensub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exId = btn.dataset.opensub;
        const sub = state.submissions.find((s) => s.exercise_id === exId);
        if (!sub) return;
        if (sub.module_id === 'sandbox') {
          state.sandboxTitle = (sub.exercise_title || '').replace(/^Libre:\s*/, '') || 'Mi algoritmo libre';
          state.sandboxCode = sub.code || '';
          state.sandboxInput = '';
          state.sandboxOutput = '';
          state.sandboxError = false;
          state.sandboxEvalHtml = '';
          state.view = 'sandbox';
          render();
          return;
        }
        const mods = getCurriculumWithCustom();
        for (let mi = 0; mi < mods.length; mi++) {
          const ei = mods[mi].exercises.findIndex((e) => e.id === exId);
          if (ei >= 0) {
            state.moduleIdx = mi;
            state.exerciseIdx = ei;
            state.view = 'modules';
            render();
            return;
          }
        }
      });
    });

    main.querySelectorAll('[data-opendiag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = state.diagrams.find((x) => x.id === Number(btn.dataset.opendiag));
        if (!d) return;
        state.fcId = d.id;
        state.fcTitle = d.title;
        state.fcNodes = parseJsonField(d.nodes_json);
        state.fcEdges = parseJsonField(d.edges_json);
        state.fcSelectedId = null;
        state.fcValidation = null;
        state.fcGeneratedCode = '';
        state.fcStatusMsg = '';
        state.view = 'diagrams';
        render();
      });
    });
  }

  function parseJsonField(val) {
    if (Array.isArray(val)) return JSON.parse(JSON.stringify(val));
    try {
      const parsed = JSON.parse(val || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  /* ==================== TEACHER DASHBOARD ==================== */
  function renderTeacherView() {
    const main = document.getElementById('mainContent');
    const data = state.teacherData || { students: [], submissions: [], diagrams: [], custom_exercises: [] };

    main.innerHTML = `
      <div class="module-header">
        <div>
          <span class="module-pill" style="color:var(--amber); border-color:rgba(251,191,36,0.4); background:rgba(251,191,36,0.12);">Panel Docente</span>
          <h1>Gestión del Curso — ${escapeHtml(state.user.name)}</h1>
          <p class="lead">Supervisa el avance de tus estudiantes, revisa algoritmos y diagramas, deja comentarios y crea nuevos retos.</p>
        </div>
        <button class="btn sm" id="teacherRefreshBtn">↻ Actualizar datos</button>
      </div>

      ${state.teacherFlash ? `<div class="feedback ${state.teacherFlash.startsWith('Error') ? 'err' : 'ok'}" style="margin-bottom:14px;">${escapeHtml(state.teacherFlash)}</div>` : ''}

      <div class="ex-tabs">
        <button class="ex-tab ${state.teacherTab === 'overview' ? 'active' : ''}" data-ttab="overview">Resumen del Grupo</button>
        <button class="ex-tab ${state.teacherTab === 'submissions' ? 'active' : ''}" data-ttab="submissions">Entregas (${data.submissions.length})</button>
        <button class="ex-tab ${state.teacherTab === 'diagrams' ? 'active' : ''}" data-ttab="diagrams">Diagramas (${data.diagrams.length})</button>
        <button class="ex-tab ${state.teacherTab === 'create' ? 'active' : ''}" data-ttab="create">+ Crear Reto (${data.custom_exercises.length})</button>
      </div>

      <div id="teacherPanelBody"></div>
    `;

    document.getElementById('teacherRefreshBtn').addEventListener('click', async () => {
      const btn = document.getElementById('teacherRefreshBtn');
      btn.textContent = 'Actualizando...';
      try {
        await refreshUserData();
        state.teacherData = await Store.teacherOverview();
        state.teacherFlash = 'Datos actualizados desde la base de datos.';
      } catch (err) {
        state.teacherFlash = `Error al actualizar: ${err.message}`;
      }
      renderTeacherView();
    });

    main.querySelectorAll('[data-ttab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.teacherTab = btn.dataset.ttab;
        state.teacherFlash = '';
        renderTeacherView();
      });
    });

    const body = document.getElementById('teacherPanelBody');
    if (state.teacherTab === 'overview') renderTeacherOverview(body, data);
    else if (state.teacherTab === 'submissions') renderTeacherSubmissions(body, data);
    else if (state.teacherTab === 'diagrams') renderTeacherDiagrams(body, data);
    else renderTeacherCreateExercise(body, data);
  }

  function renderTeacherOverview(body, data) {
    const passedTotal = data.submissions.filter((s) => s.passed).length;
    body.innerHTML = `
      <div class="kpi-grid" style="margin-bottom:18px;">
        <div class="kpi-card"><div class="kpi-val">${data.students.length}</div><div class="kpi-lbl">Estudiantes registrados</div></div>
        <div class="kpi-card"><div class="kpi-val" style="color:var(--green)">${passedTotal}</div><div class="kpi-lbl">Ejercicios aprobados</div></div>
        <div class="kpi-card"><div class="kpi-val" style="color:#a5b4fc">${data.diagrams.length}</div><div class="kpi-lbl">Diagramas enviados</div></div>
        <div class="kpi-card"><div class="kpi-val" style="color:var(--amber)">${data.custom_exercises.length}</div><div class="kpi-lbl">Retos propios creados</div></div>
      </div>

      <section class="exercise-card">
        <h3 style="font-size:17px;">Progreso por estudiante</h3>
        ${
          data.students.length === 0
            ? `<p style="color:var(--muted);">Aún no hay estudiantes registrados.</p>`
            : `<table class="tests-table">
                <thead><tr><th>Estudiante</th><th>Correo</th><th>Aprobados</th><th>Diagramas</th><th>XP Total</th></tr></thead>
                <tbody>
                  ${data.students
                    .map(
                      (st) => `
                    <tr>
                      <td><strong>${escapeHtml(st.name)}</strong></td>
                      <td>${escapeHtml(st.email)}</td>
                      <td>${st.completed_count}</td>
                      <td>${st.diagrams_count}</td>
                      <td><span class="xp-badge">${st.total_xp} XP</span></td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>`
        }
      </section>
    `;
  }

  function renderTeacherSubmissions(body, data) {
    const names = Array.from(new Set(data.submissions.map((s) => s.student_name).filter(Boolean)));
    const filtered =
      state.teacherFilterStudent === 'all'
        ? data.submissions
        : data.submissions.filter((s) => s.student_name === state.teacherFilterStudent);

    body.innerHTML = `
      <section class="exercise-card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
          <h3 style="font-size:17px;">Entregas de algoritmos de los estudiantes (${filtered.length})</h3>
          <select class="select-field" id="teacherSubFilter" style="width:auto; min-width:190px; padding:6px 10px;">
            <option value="all" ${state.teacherFilterStudent === 'all' ? 'selected' : ''}>Todos los alumnos</option>
            ${names
              .map(
                (n) =>
                  `<option value="${escapeHtml(n)}" ${state.teacherFilterStudent === n ? 'selected' : ''}>${escapeHtml(n)}</option>`
              )
              .join('')}
          </select>
        </div>
        ${
          filtered.length === 0
            ? `<p style="color:var(--muted);">Todavía no hay entregas registradas para este filtro.</p>`
            : filtered
                .map(
                  (s) => `
              <div class="sub-card">
                <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                  <div>
                    <strong>${escapeHtml(s.student_name)}</strong> — ${escapeHtml(s.exercise_title)}
                    <span style="color:var(--muted); font-size:12px;"> (${escapeHtml(formatDate(s.updated_at))})</span>
                  </div>
                  <span class="${s.passed ? 'status-pass' : 'status-fail'}">${s.passed ? 'Aprobado ✓' : 'Falló ✗'} • ${escapeHtml(s.score_text)}</span>
                </div>
                <pre class="sub-code">${escapeHtml(s.code)}</pre>
                <div class="inline-form">
                  <input class="input-field" id="fb-sub-${s.id}" value="${escapeHtml(s.teacher_feedback || '')}" placeholder="Escribe retroalimentación para el estudiante..." />
                  <button class="btn primary sm" data-savefb-sub="${s.id}">Guardar comentario</button>
                </div>
              </div>
            `
                )
                .join('')
        }
      </section>
    `;

    document.getElementById('teacherSubFilter')?.addEventListener('change', (e) => {
      state.teacherFilterStudent = e.target.value;
      renderTeacherSubmissions(body, data);
    });

    body.querySelectorAll('[data-savefb-sub]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.savefbSub);
        const val = document.getElementById(`fb-sub-${id}`).value;
        btn.disabled = true;
        try {
          await Store.teacherFeedbackSubmission(id, val);
          state.teacherData = await Store.teacherOverview();
          btn.textContent = 'Guardado ✓';
        } catch (err) {
          btn.textContent = 'Error';
          state.teacherFlash = `Error al guardar comentario: ${err.message}`;
        } finally {
          btn.disabled = false;
          setTimeout(() => (btn.textContent = 'Guardar comentario'), 1500);
        }
      });
    });
  }

  function renderTeacherDiagrams(body, data) {
    const names = Array.from(new Set(data.diagrams.map((d) => d.student_name).filter(Boolean)));
    const filtered =
      state.teacherFilterStudent === 'all'
        ? data.diagrams
        : data.diagrams.filter((d) => d.student_name === state.teacherFilterStudent);

    body.innerHTML = `
      <section class="exercise-card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
          <h3 style="font-size:17px;">Diagramas de flujo creados por los estudiantes (${filtered.length})</h3>
          <select class="select-field" id="teacherDiagFilter" style="width:auto; min-width:190px; padding:6px 10px;">
            <option value="all" ${state.teacherFilterStudent === 'all' ? 'selected' : ''}>Todos los alumnos</option>
            ${names
              .map(
                (n) =>
                  `<option value="${escapeHtml(n)}" ${state.teacherFilterStudent === n ? 'selected' : ''}>${escapeHtml(n)}</option>`
              )
              .join('')}
          </select>
        </div>
        ${
          filtered.length === 0
            ? `<p style="color:var(--muted);">Todavía no hay diagramas guardados para este filtro.</p>`
            : filtered
                .map((d) => {
                  const nodes = parseJsonField(d.nodes_json);
                  const edges = parseJsonField(d.edges_json);
                  return `
                    <div class="sub-card">
                      <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                        <div>
                          <strong>${escapeHtml(d.student_name)}</strong> — ${escapeHtml(d.title)}
                          <span style="color:var(--muted); font-size:12px;"> (${escapeHtml(formatDate(d.updated_at))})</span>
                        </div>
                        <span class="${d.validation_ok ? 'status-pass' : 'status-fail'}">
                          ${d.validation_ok ? 'Estructura válida ✓' : 'Con observaciones'}
                        </span>
                      </div>
                      <div style="font-size:13px; color:var(--muted);">${escapeHtml(d.validation_summary)}</div>
                      <div style="max-width:620px;">
                        ${FC.renderSvgMarkup(nodes, edges, { interactive: false, height: 340 })}
                      </div>
                      <div class="inline-form">
                        <input class="input-field" id="fb-diag-${d.id}" value="${escapeHtml(d.teacher_feedback || '')}" placeholder="Escribe retroalimentación sobre este diagrama..." />
                        <button class="btn primary sm" data-savefb-diag="${d.id}">Guardar comentario</button>
                      </div>
                    </div>
                  `;
                })
                .join('')
        }
      </section>
    `;

    document.getElementById('teacherDiagFilter')?.addEventListener('change', (e) => {
      state.teacherFilterStudent = e.target.value;
      renderTeacherDiagrams(body, data);
    });

    body.querySelectorAll('[data-savefb-diag]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.savefbDiag);
        const val = document.getElementById(`fb-diag-${id}`).value;
        btn.disabled = true;
        try {
          await Store.teacherFeedbackDiagram(id, val);
          state.teacherData = await Store.teacherOverview();
          btn.textContent = 'Guardado ✓';
        } catch (err) {
          btn.textContent = 'Error';
          state.teacherFlash = `Error al guardar comentario: ${err.message}`;
        } finally {
          btn.disabled = false;
          setTimeout(() => (btn.textContent = 'Guardar comentario'), 1500);
        }
      });
    });
  }

  function renderTeacherCreateExercise(body, data) {
    body.innerHTML = `
      <section class="exercise-card">
        <h3 style="font-size:17px;">Crear nuevo reto de pseudocódigo con evaluación automática</h3>
        <form id="createExForm" style="display:flex; flex-direction:column; gap:13px;">
          <div class="grid-2" style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="form-group">
              <label>Módulo destino</label>
              <select class="select-field" id="ceMod">
                ${window.CURRICULUM.map((m) => `<option value="${m.id}">Módulo ${m.number} — ${escapeHtml(m.title)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Puntos XP</label>
              <input class="input-field" id="ceXp" type="number" value="100" min="10" max="500" />
            </div>
          </div>

          <div class="form-group">
            <label>Título del reto</label>
            <input class="input-field" id="ceTitle" placeholder="Ej. Doble de un número" required />
          </div>

          <div class="form-group">
            <label>Enunciado para el estudiante</label>
            <textarea class="input-field" id="cePrompt" rows="2" placeholder="Lee un número n e imprime su doble (n * 2)." required></textarea>
          </div>

          <div class="grid-2" style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="form-group">
              <label>Código inicial</label>
              <textarea class="input-area" id="ceStarter" rows="5">INICIO
  LEER n
  // Escribe tu solución
FIN</textarea>
            </div>
            <div class="form-group">
              <label>Solución de referencia</label>
              <textarea class="input-area" id="ceSolution" rows="5">INICIO
  LEER n
  ESCRIBIR n * 2
FIN</textarea>
            </div>
          </div>

          <div class="form-group">
            <label>Casos de prueba (formato: <code>entradas separadas por coma => salida esperada</code>, uno por línea)</label>
            <textarea class="input-area" id="ceTests" rows="3">5 => 10
12 => 24</textarea>
          </div>

          <div class="form-group">
            <label>Pista opcional</label>
            <input class="input-field" id="ceHint" placeholder="Multiplica n * 2 y muéstralo con ESCRIBIR." />
          </div>

          <div class="actions-row">
            <button type="submit" class="btn primary">Publicar reto en el módulo</button>
          </div>
          <div id="ceFeedback"></div>
        </form>

        ${
          data.custom_exercises.length
            ? `
          <div style="border-top:1px solid var(--border); padding-top:14px;">
            <h3 style="font-size:15px; margin-bottom:10px;">Retos personalizados publicados (${data.custom_exercises.length})</h3>
            <div style="display:flex; flex-direction:column; gap:8px;">
              ${data.custom_exercises
                .map(
                  (ce) => `
                <div class="sub-card" style="flex-direction:row; justify-content:space-between; align-items:center;">
                  <div>
                    <strong>${escapeHtml(ce.title)}</strong>
                    <span style="color:var(--muted); font-size:12.5px;"> • ${escapeHtml(ce.module_id)} • +${ce.xp} XP</span>
                  </div>
                  <button class="btn sm danger" data-delce="${ce.id}">Eliminar</button>
                </div>`
                )
                .join('')}
            </div>
          </div>
        `
            : ''
        }
      </section>
    `;

    document.getElementById('createExForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawTests = document.getElementById('ceTests').value.trim().split('\n').filter(Boolean);
      const tests = rawTests
        .map((line, i) => {
          const [left, right] = line.split('=>');
          if (right === undefined) return null;
          return {
            name: `Prueba ${i + 1}`,
            inputs: left.trim() ? left.split(',').map((s) => s.trim()) : [],
            expected: [right.trim()],
          };
        })
        .filter(Boolean);

      if (!tests.length) {
        document.getElementById('ceFeedback').innerHTML = `<div class="feedback err">Agrega al menos un caso de prueba con el formato: entrada => salida</div>`;
        return;
      }

      try {
        await Store.createExercise({
          module_id: document.getElementById('ceMod').value,
          title: document.getElementById('ceTitle').value,
          prompt: document.getElementById('cePrompt').value,
          sample_input: tests[0].inputs.join('\n'),
          starter_code: document.getElementById('ceStarter').value,
          solution: document.getElementById('ceSolution').value,
          hint: document.getElementById('ceHint').value,
          xp: Number(document.getElementById('ceXp').value || 100),
          tests,
        });

        await refreshUserData();
        state.teacherData = await Store.teacherOverview();
        state.teacherFlash = 'Reto publicado correctamente y ya visible para todos los estudiantes.';
        renderTeacherView();
      } catch (err) {
        document.getElementById('ceFeedback').innerHTML = `<div class="feedback err">Error al publicar reto: ${escapeHtml(err.message)}</div>`;
      }
    });

    body.querySelectorAll('[data-delce]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await Store.deleteExercise(btn.dataset.delce);
          await refreshUserData();
          state.teacherData = await Store.teacherOverview();
          state.teacherFlash = 'Reto eliminado.';
          renderTeacherView();
        } catch (err) {
          state.teacherFlash = `Error al eliminar reto: ${err.message}`;
          renderTeacherView();
        }
      });
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.menuOpen) {
      state.menuOpen = false;
      document.getElementById('sidebarDrawer')?.classList.remove('open');
      document.getElementById('sidebarBackdrop')?.classList.remove('open');
    }
  });

  hydrateSession();
})();
