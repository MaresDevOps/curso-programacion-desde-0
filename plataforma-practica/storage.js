/**
 * Capa de datos dual (CodeZeroStore):
 * - Si el backend Flask (/api/*) está disponible, sincroniza con SQLite.
 * - Si corre en estático (GitHub Pages / archivo local), usa una base completa en localStorage
 *   con las mismas cuentas demo, entregas, diagramas, comentarios y retos del profesor.
 */
(function (global) {
  'use strict';

  const TOKEN_KEY = 'codezero_auth_token_v3';
  const LOCAL_DB_KEY = 'codezero_static_db_v3';

  let mode = 'checking'; // 'supabase' | 'api' | 'local'

  function getSupabaseConfig() {
    const cfg = global.CODEZERO_SUPABASE || {};
    const url = (cfg.url || '').trim().replace(/\/+$/, '');
    const anonKey = (cfg.anonKey || '').trim();
    return url && anonKey ? { url, anonKey } : null;
  }

  async function supabaseRpc(fnName, params = {}) {
    const cfg = getSupabaseConfig();
    if (!cfg) throw new Error('Supabase no está configurado.');
    const res = await fetch(`${cfg.url}/rest/v1/rpc/${fnName}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: cfg.anonKey,
        Authorization: `Bearer ${cfg.anonKey}`,
      },
      body: JSON.stringify(params),
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (_) {
      data = null;
    }
    if (!res.ok) {
      const msg = (data && (data.message || data.error || data.hint)) || `Error de base de datos (${res.status})`;
      throw new Error(msg);
    }
    return data;
  }

  function nowStr() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function defaultLocalDB() {
    const ts = nowStr();
    return {
      nextId: 10,
      users: [
        { id: 1, name: 'Prof. Jorge Mares', email: 'profesor@codezero.edu', password: 'profe123', role: 'teacher', created_at: ts },
        { id: 2, name: 'Emiliano', email: 'emiliano@codezero.edu', password: 'alumno123', role: 'student', created_at: ts },
        { id: 3, name: 'Ximena', email: 'ximena@codezero.edu', password: 'ximena123', role: 'student', created_at: ts },
      ],
      sessions: {},
      submissions: [
        {
          id: 1,
          user_id: 2,
          exercise_id: 'm2-e1',
          module_id: 'mod-2',
          exercise_title: 'Saludo personalizado',
          code: 'INICIO\n  LEER nombre\n  ESCRIBIR "Hola, ", nombre, "!"\nFIN',
          passed: 1,
          score_text: '2/2 pruebas aprobadas',
          xp_awarded: 70,
          teacher_feedback: '¡Muy bien estructurado, Emiliano!',
          updated_at: ts,
        },
      ],
      diagrams: [
        {
          id: 1,
          user_id: 2,
          title: 'Verificar mayoría de edad',
          nodes_json: JSON.stringify([
            { id: 'n1', type: 'start', label: 'INICIO', x: 260, y: 28 },
            { id: 'n2', type: 'io', label: 'LEER edad', x: 260, y: 120 },
            { id: 'n3', type: 'decision', label: 'edad >= 18', x: 260, y: 225 },
            { id: 'n4', type: 'io', label: 'ESCRIBIR "Mayor"', x: 75, y: 350 },
            { id: 'n5', type: 'io', label: 'ESCRIBIR "Menor"', x: 445, y: 350 },
            { id: 'n6', type: 'end', label: 'FIN', x: 260, y: 465 },
          ]),
          edges_json: JSON.stringify([
            { from: 'n1', to: 'n2', label: '' },
            { from: 'n2', to: 'n3', label: '' },
            { from: 'n3', to: 'n4', label: 'Sí' },
            { from: 'n3', to: 'n5', label: 'No' },
            { from: 'n4', to: 'n6', label: '' },
            { from: 'n5', to: 'n6', label: '' },
          ]),
          validation_ok: 1,
          validation_summary: 'Diagrama válido: contiene Inicio, Fin, 6 nodos y flujo conectado correctamente.',
          teacher_feedback: 'Excelente uso del rombo de decisión.',
          updated_at: ts,
        },
      ],
      custom_exercises: [],
    };
  }

  function ensureSeededUsers(db) {
    let changed = false;
    const required = [
      { name: 'Prof. Jorge Mares', email: 'profesor@codezero.edu', password: 'profe123', role: 'teacher' },
      { name: 'Emiliano', email: 'emiliano@codezero.edu', password: 'alumno123', role: 'student' },
      { name: 'Ximena', email: 'ximena@codezero.edu', password: 'ximena123', role: 'student' },
    ];
    for (const u of required) {
      if (!db.users.some((x) => x.email === u.email)) {
        db.users.push({ id: db.nextId++, ...u, created_at: nowStr() });
        changed = true;
      }
    }
    if (changed) saveLocalDB(db);
    return db;
  }

  function loadLocalDB() {
    try {
      const raw = localStorage.getItem(LOCAL_DB_KEY);
      if (raw) return ensureSeededUsers(JSON.parse(raw));
    } catch (_) {}
    const db = defaultLocalDB();
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
    return db;
  }

  function saveLocalDB(db) {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function setToken(tok) {
    if (tok) localStorage.setItem(TOKEN_KEY, tok);
    else localStorage.removeItem(TOKEN_KEY);
  }

  async function detectMode() {
    if (mode !== 'checking') return mode;
    if (getSupabaseConfig()) {
      mode = 'supabase';
      return mode;
    }
    if (location.protocol === 'file:' || location.hostname.endsWith('github.io')) {
      mode = 'local';
      return mode;
    }
    try {
      const res = await fetch('/api/me', { method: 'GET' });
      // Flask returns 401 JSON when unauthenticated, or 200 when authenticated.
      // Static servers return 404 HTML.
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json') && (res.status === 200 || res.status === 401)) {
        mode = 'api';
      } else {
        mode = 'local';
      }
    } catch (_) {
      mode = 'local';
    }
    return mode;
  }

  async function apiFetch(path, options = {}) {
    const token = getToken();
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(path, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Error HTTP ${res.status}`);
    return data;
  }

  function localUserFromToken(db) {
    const tok = getToken();
    if (!tok || !db.sessions[tok]) return null;
    const uid = db.sessions[tok];
    return db.users.find((u) => u.id === uid) || null;
  }

  const Store = {
    async getMode() {
      return detectMode();
    },

    async register({ name, email, password, role }) {
      const m = await detectMode();
      if (m === 'supabase') {
        const res = await supabaseRpc('cz_register', {
          p_name: name,
          p_email: email,
          p_password: password,
          p_role: role === 'teacher' ? 'teacher' : 'student',
        });
        setToken(res.token);
        return res;
      }
      if (m === 'api') {
        const res = await apiFetch('/api/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password, role }),
        });
        setToken(res.token);
        return res;
      }
      const db = loadLocalDB();
      const normEmail = email.trim().toLowerCase();
      if (!name.trim() || !normEmail || password.length < 4) {
        throw new Error('Completa nombre, correo y una contraseña de al menos 4 caracteres.');
      }
      if (db.users.some((u) => u.email === normEmail)) {
        throw new Error('Ese correo ya está registrado. Inicia sesión.');
      }
      const user = {
        id: db.nextId++,
        name: name.trim(),
        email: normEmail,
        password,
        role: role === 'teacher' ? 'teacher' : 'student',
        created_at: nowStr(),
      };
      db.users.push(user);
      const token = 'loc_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      db.sessions[token] = user.id;
      saveLocalDB(db);
      setToken(token);
      return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
    },

    async login({ email, password }) {
      const m = await detectMode();
      if (m === 'supabase') {
        const res = await supabaseRpc('cz_login', {
          p_email: email,
          p_password: password,
        });
        setToken(res.token);
        return res;
      }
      if (m === 'api') {
        const res = await apiFetch('/api/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setToken(res.token);
        return res;
      }
      const db = loadLocalDB();
      const normEmail = email.trim().toLowerCase();
      const user = db.users.find((u) => u.email === normEmail && u.password === password);
      if (!user) throw new Error('Correo o contraseña incorrectos.');
      const token = 'loc_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      db.sessions[token] = user.id;
      saveLocalDB(db);
      setToken(token);
      return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
    },

    async logout() {
      const m = await detectMode();
      if (m === 'supabase') {
        try {
          if (getToken()) await supabaseRpc('cz_logout', { p_token: getToken() });
        } catch (_) {}
      } else if (m === 'api') {
        try {
          await apiFetch('/api/logout', { method: 'POST' });
        } catch (_) {}
      } else {
        const db = loadLocalDB();
        delete db.sessions[getToken()];
        saveLocalDB(db);
      }
      setToken('');
    },

    async me() {
      if (!getToken()) return null;
      const m = await detectMode();
      if (m === 'supabase') {
        try {
          const data = await supabaseRpc('cz_me', { p_token: getToken() });
          if (!data || !data.user) {
            setToken('');
            return null;
          }
          return data;
        } catch (_) {
          setToken('');
          return null;
        }
      }
      if (m === 'api') {
        try {
          return await apiFetch('/api/me');
        } catch (_) {
          setToken('');
          return null;
        }
      }
      const db = loadLocalDB();
      const u = localUserFromToken(db);
      if (!u) {
        setToken('');
        return null;
      }
      return {
        user: { id: u.id, name: u.name, email: u.email, role: u.role },
        submissions: db.submissions.filter((s) => s.user_id === u.id),
        diagrams: db.diagrams.filter((d) => d.user_id === u.id),
      };
    },

    async getCustomExercises() {
      const m = await detectMode();
      if (m === 'supabase') {
        const rows = (await supabaseRpc('cz_get_custom_exercises', {})) || [];
        return rows.map((r) => ({
          id: r.id,
          moduleId: r.module_id,
          type: 'code',
          isCustom: true,
          title: r.title,
          prompt: r.prompt,
          sampleInput: r.sample_input,
          starterCode: r.starter_code,
          hint: r.hint,
          solution: r.solution,
          tests: JSON.parse(r.tests_json || '[]'),
          xp: r.xp,
        }));
      }
      if (m === 'api') {
        const res = await apiFetch('/api/custom-exercises');
        return res.exercises || [];
      }
      const db = loadLocalDB();
      return (db.custom_exercises || []).map((r) => ({
        id: r.id,
        moduleId: r.module_id,
        type: 'code',
        isCustom: true,
        title: r.title,
        prompt: r.prompt,
        sampleInput: r.sample_input,
        starterCode: r.starter_code,
        hint: r.hint,
        solution: r.solution,
        tests: JSON.parse(r.tests_json),
        xp: r.xp,
      }));
    },

    async saveSubmission(payload) {
      const m = await detectMode();
      if (m === 'supabase') {
        return supabaseRpc('cz_save_submission', {
          p_token: getToken(),
          p_exercise_id: payload.exercise_id,
          p_module_id: payload.module_id,
          p_exercise_title: payload.exercise_title,
          p_code: payload.code || '',
          p_passed: payload.passed ? 1 : 0,
          p_score_text: payload.score_text || '',
          p_xp_awarded: payload.passed ? Number(payload.xp_awarded || 0) : 0,
        });
      }
      if (m === 'api') {
        return apiFetch('/api/submissions', { method: 'POST', body: JSON.stringify(payload) });
      }
      const db = loadLocalDB();
      const u = localUserFromToken(db);
      if (!u) throw new Error('Sesión expirada.');
      const existing = db.submissions.find((s) => s.user_id === u.id && s.exercise_id === payload.exercise_id);
      const passed = payload.passed ? 1 : 0;
      const xp = passed ? Number(payload.xp_awarded || 0) : 0;
      if (existing) {
        existing.code = payload.code || '';
        existing.passed = existing.passed || passed ? 1 : 0;
        existing.score_text = payload.score_text || '';
        existing.xp_awarded = Math.max(existing.xp_awarded, xp);
        existing.updated_at = nowStr();
      } else {
        db.submissions.push({
          id: db.nextId++,
          user_id: u.id,
          exercise_id: payload.exercise_id,
          module_id: payload.module_id,
          exercise_title: payload.exercise_title,
          code: payload.code || '',
          passed,
          score_text: payload.score_text || '',
          xp_awarded: xp,
          teacher_feedback: '',
          updated_at: nowStr(),
        });
      }
      saveLocalDB(db);
      return { ok: true };
    },

    async saveDiagram(payload) {
      const m = await detectMode();
      if (m === 'supabase') {
        return supabaseRpc('cz_save_diagram', {
          p_token: getToken(),
          p_id: payload.id ? Number(payload.id) : null,
          p_title: payload.title || 'Mi diagrama',
          p_nodes_json: JSON.stringify(payload.nodes || []),
          p_edges_json: JSON.stringify(payload.edges || []),
          p_validation_ok: payload.validation_ok ? 1 : 0,
          p_validation_summary: payload.validation_summary || '',
        });
      }
      if (m === 'api') {
        return apiFetch('/api/diagrams', { method: 'POST', body: JSON.stringify(payload) });
      }
      const db = loadLocalDB();
      const u = localUserFromToken(db);
      if (!u) throw new Error('Sesión expirada.');
      if (payload.id) {
        const d = db.diagrams.find((x) => x.id === payload.id && x.user_id === u.id);
        if (!d) throw new Error('Diagrama no encontrado.');
        d.title = payload.title;
        d.nodes_json = JSON.stringify(payload.nodes || []);
        d.edges_json = JSON.stringify(payload.edges || []);
        d.validation_ok = payload.validation_ok ? 1 : 0;
        d.validation_summary = payload.validation_summary || '';
        d.updated_at = nowStr();
        saveLocalDB(db);
        return { ok: true, id: d.id };
      }
      const id = db.nextId++;
      db.diagrams.push({
        id,
        user_id: u.id,
        title: payload.title || 'Mi diagrama',
        nodes_json: JSON.stringify(payload.nodes || []),
        edges_json: JSON.stringify(payload.edges || []),
        validation_ok: payload.validation_ok ? 1 : 0,
        validation_summary: payload.validation_summary || '',
        teacher_feedback: '',
        updated_at: nowStr(),
      });
      saveLocalDB(db);
      return { ok: true, id };
    },

    async deleteDiagram(id) {
      const m = await detectMode();
      if (m === 'supabase') {
        return supabaseRpc('cz_delete_diagram', { p_token: getToken(), p_id: Number(id) });
      }
      if (m === 'api') {
        return apiFetch(`/api/diagrams/${id}`, { method: 'DELETE' });
      }
      const db = loadLocalDB();
      const u = localUserFromToken(db);
      db.diagrams = db.diagrams.filter((d) => !(d.id === id && d.user_id === u.id));
      saveLocalDB(db);
      return { ok: true };
    },

    async teacherOverview() {
      const m = await detectMode();
      if (m === 'supabase') {
        return supabaseRpc('cz_teacher_overview', { p_token: getToken() });
      }
      if (m === 'api') return apiFetch('/api/teacher/overview');
      const db = loadLocalDB();
      const students = db.users
        .filter((u) => u.role === 'student')
        .map((u) => {
          const subs = db.submissions.filter((s) => s.user_id === u.id);
          return {
            id: u.id,
            name: u.name,
            email: u.email,
            created_at: u.created_at,
            completed_count: subs.filter((s) => s.passed === 1).length,
            total_xp: subs.reduce((acc, s) => acc + (s.xp_awarded || 0), 0),
            diagrams_count: db.diagrams.filter((d) => d.user_id === u.id).length,
          };
        })
        .sort((a, b) => b.total_xp - a.total_xp);

      const userById = Object.fromEntries(db.users.map((u) => [u.id, u]));
      const submissions = db.submissions.map((s) => ({
        ...s,
        student_name: userById[s.user_id]?.name || 'Alumno',
        student_email: userById[s.user_id]?.email || '',
      }));
      const diagrams = db.diagrams.map((d) => ({
        ...d,
        student_name: userById[d.user_id]?.name || 'Alumno',
        student_email: userById[d.user_id]?.email || '',
      }));
      return { students, submissions, diagrams, custom_exercises: db.custom_exercises || [] };
    },

    async teacherFeedbackSubmission(subId, feedback) {
      const m = await detectMode();
      if (m === 'supabase') {
        return supabaseRpc('cz_teacher_feedback_submission', {
          p_token: getToken(),
          p_sub_id: Number(subId),
          p_feedback: feedback || '',
        });
      }
      if (m === 'api') {
        return apiFetch(`/api/teacher/feedback/submission/${subId}`, {
          method: 'POST',
          body: JSON.stringify({ feedback }),
        });
      }
      const db = loadLocalDB();
      const s = db.submissions.find((x) => x.id === subId);
      if (s) s.teacher_feedback = feedback;
      saveLocalDB(db);
      return { ok: true };
    },

    async teacherFeedbackDiagram(diagId, feedback) {
      const m = await detectMode();
      if (m === 'supabase') {
        return supabaseRpc('cz_teacher_feedback_diagram', {
          p_token: getToken(),
          p_diag_id: Number(diagId),
          p_feedback: feedback || '',
        });
      }
      if (m === 'api') {
        return apiFetch(`/api/teacher/feedback/diagram/${diagId}`, {
          method: 'POST',
          body: JSON.stringify({ feedback }),
        });
      }
      const db = loadLocalDB();
      const d = db.diagrams.find((x) => x.id === diagId);
      if (d) d.teacher_feedback = feedback;
      saveLocalDB(db);
      return { ok: true };
    },

    async createExercise(payload) {
      const m = await detectMode();
      if (m === 'supabase') {
        return supabaseRpc('cz_create_exercise', {
          p_token: getToken(),
          p_module_id: payload.module_id,
          p_title: payload.title,
          p_prompt: payload.prompt,
          p_sample_input: payload.sample_input || '',
          p_starter_code: payload.starter_code || 'INICIO\n  // Tu solución\nFIN',
          p_hint: payload.hint || '',
          p_solution: payload.solution || '',
          p_tests_json: JSON.stringify(payload.tests || []),
          p_xp: Number(payload.xp || 80),
        });
      }
      if (m === 'api') {
        return apiFetch('/api/teacher/exercises', { method: 'POST', body: JSON.stringify(payload) });
      }
      const db = loadLocalDB();
      const u = localUserFromToken(db);
      const id = 'custom-' + Math.random().toString(36).slice(2, 8);
      db.custom_exercises.push({
        id,
        module_id: payload.module_id,
        title: payload.title,
        prompt: payload.prompt,
        sample_input: payload.sample_input || '',
        starter_code: payload.starter_code || 'INICIO\n  // Tu solución\nFIN',
        hint: payload.hint || '',
        solution: payload.solution || '',
        tests_json: JSON.stringify(payload.tests || []),
        xp: Number(payload.xp || 80),
        created_by: u?.id || 1,
        created_at: nowStr(),
      });
      saveLocalDB(db);
      return { ok: true, id };
    },

    async deleteExercise(exId) {
      const m = await detectMode();
      if (m === 'supabase') {
        return supabaseRpc('cz_delete_exercise', { p_token: getToken(), p_ex_id: exId });
      }
      if (m === 'api') {
        return apiFetch(`/api/teacher/exercises/${exId}`, { method: 'DELETE' });
      }
      const db = loadLocalDB();
      db.custom_exercises = db.custom_exercises.filter((e) => e.id !== exId);
      saveLocalDB(db);
      return { ok: true };
    },
  };

  global.CodeZeroStore = Store;
})(window);
