import json
import os
import secrets
import sqlite3
from datetime import datetime
from functools import wraps

from flask import Flask, g, jsonify, request, send_from_directory
from werkzeug.security import check_password_hash, generate_password_hash

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "codezero.db")

app = Flask(__name__, static_folder=BASE_DIR, static_url_path="")


def now_iso():
    return datetime.now().strftime("%Y-%m-%d %H:%M")


def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
    return g.db


@app.teardown_appcontext
def close_db(error=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    db = sqlite3.connect(DB_PATH)
    db.row_factory = sqlite3.Row
    db.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('student', 'teacher')),
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS submissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            exercise_id TEXT NOT NULL,
            module_id TEXT NOT NULL,
            exercise_title TEXT NOT NULL,
            code TEXT DEFAULT '',
            passed INTEGER NOT NULL DEFAULT 0,
            score_text TEXT DEFAULT '',
            xp_awarded INTEGER NOT NULL DEFAULT 0,
            teacher_feedback TEXT DEFAULT '',
            updated_at TEXT NOT NULL,
            UNIQUE(user_id, exercise_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS diagrams (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            nodes_json TEXT NOT NULL,
            edges_json TEXT NOT NULL,
            validation_ok INTEGER NOT NULL DEFAULT 0,
            validation_summary TEXT DEFAULT '',
            teacher_feedback TEXT DEFAULT '',
            updated_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS custom_exercises (
            id TEXT PRIMARY KEY,
            module_id TEXT NOT NULL,
            title TEXT NOT NULL,
            prompt TEXT NOT NULL,
            sample_input TEXT DEFAULT '',
            starter_code TEXT NOT NULL,
            hint TEXT DEFAULT '',
            solution TEXT NOT NULL,
            tests_json TEXT NOT NULL,
            xp INTEGER NOT NULL DEFAULT 80,
            created_by INTEGER,
            created_at TEXT NOT NULL,
            FOREIGN KEY (created_by) REFERENCES users(id)
        );
        """
    )

    # Seed demo accounts if empty
    cur = db.execute("SELECT COUNT(*) AS c FROM users").fetchone()
    if cur["c"] == 0:
        ts = now_iso()
        db.execute(
            "INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)",
            ("Prof. Jorge Mares", "profesor@codezero.edu", generate_password_hash("profe123"), "teacher", ts),
        )
        cur_stu = db.execute(
            "INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)",
            ("Emiliano", "emiliano@codezero.edu", generate_password_hash("alumno123"), "student", ts),
        )
        emiliano_id = cur_stu.lastrowid

        # Seed one completed exercise and one valid flowchart for Emiliano so Teacher dashboard has live examples
        db.execute(
            """
            INSERT INTO submissions
              (user_id, exercise_id, module_id, exercise_title, code, passed, score_text, xp_awarded, teacher_feedback, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                emiliano_id,
                "m2-e1",
                "mod-2",
                "Saludo personalizado",
                'INICIO\n  LEER nombre\n  ESCRIBIR "Hola, ", nombre, "!"\nFIN',
                1,
                "2/2 pruebas aprobadas",
                70,
                "¡Muy bien estructurado, Emiliano!",
                ts,
            ),
        )

        sample_nodes = [
            {"id": "n1", "type": "start", "label": "INICIO", "x": 260, "y": 30},
            {"id": "n2", "type": "io", "label": "LEER edad", "x": 260, "y": 130},
            {"id": "n3", "type": "decision", "label": "edad >= 18", "x": 260, "y": 240},
            {"id": "n4", "type": "io", "label": 'ESCRIBIR "Mayor"', "x": 80, "y": 370},
            {"id": "n5", "type": "io", "label": 'ESCRIBIR "Menor"', "x": 440, "y": 370},
            {"id": "n6", "type": "end", "label": "FIN", "x": 260, "y": 480},
        ]
        sample_edges = [
            {"from": "n1", "to": "n2", "label": ""},
            {"from": "n2", "to": "n3", "label": ""},
            {"from": "n3", "to": "n4", "label": "Sí"},
            {"from": "n3", "to": "n5", "label": "No"},
            {"from": "n4", "to": "n6", "label": ""},
            {"from": "n5", "to": "n6", "label": ""},
        ]
        db.execute(
            """
            INSERT INTO diagrams
              (user_id, title, nodes_json, edges_json, validation_ok, validation_summary, teacher_feedback, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                emiliano_id,
                "Verificar mayoría de edad",
                json.dumps(sample_nodes),
                json.dumps(sample_edges),
                1,
                "Diagrama válido: contiene Inicio, Fin, 6 nodos y flujo conectado correctamente.",
                "Excelente uso del rombo de decisión.",
                ts,
            ),
        )
        db.commit()

    # Ensure additional student accounts exist without wiping existing data
    if not db.execute("SELECT id FROM users WHERE email = ?", ("ximena@codezero.edu",)).fetchone():
        db.execute(
            "INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)",
            ("Ximena", "ximena@codezero.edu", generate_password_hash("ximena123"), "student", now_iso()),
        )
        db.commit()
    db.close()


def current_user():
    auth = request.headers.get("Authorization", "")
    token = auth.replace("Bearer ", "").strip() if auth.startswith("Bearer ") else ""
    if not token:
        return None
    db = get_db()
    row = db.execute(
        """
        SELECT u.id, u.name, u.email, u.role, u.created_at
        FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token = ?
        """,
        (token,),
    ).fetchone()
    return dict(row) if row else None


def require_auth(role=None):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = current_user()
            if not user:
                return jsonify({"error": "Debes iniciar sesión."}), 401
            if role and user["role"] != role:
                return jsonify({"error": "No tienes permisos para esta acción."}), 403
            g.user = user
            return fn(*args, **kwargs)

        return wrapper

    return decorator


# --- Static Frontend ---
@app.route("/")
def serve_index():
    return send_from_directory(BASE_DIR, "index.html")


# --- Auth ---
@app.route("/api/register", methods=["POST"])
def api_register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    role = data.get("role") if data.get("role") in ("student", "teacher") else "student"

    if not name or not email or len(password) < 4:
        return jsonify({"error": "Completa nombre, correo y una contraseña de al menos 4 caracteres."}), 400

    db = get_db()
    existing = db.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
    if existing:
        return jsonify({"error": "Ese correo ya está registrado. Inicia sesión."}), 409

    ts = now_iso()
    cur = db.execute(
        "INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)",
        (name, email, generate_password_hash(password), role, ts),
    )
    user_id = cur.lastrowid
    token = secrets.token_hex(24)
    db.execute("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)", (token, user_id, ts))
    db.commit()

    return jsonify(
        {
            "token": token,
            "user": {"id": user_id, "name": name, "email": email, "role": role},
        }
    )


@app.route("/api/login", methods=["POST"])
def api_login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    db = get_db()
    row = db.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if not row or not check_password_hash(row["password_hash"], password):
        return jsonify({"error": "Correo o contraseña incorrectos."}), 401

    token = secrets.token_hex(24)
    db.execute("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)", (token, row["id"], now_iso()))
    db.commit()

    return jsonify(
        {
            "token": token,
            "user": {"id": row["id"], "name": row["name"], "email": row["email"], "role": row["role"]},
        }
    )


@app.route("/api/logout", methods=["POST"])
def api_logout():
    auth = request.headers.get("Authorization", "")
    token = auth.replace("Bearer ", "").strip() if auth.startswith("Bearer ") else ""
    if token:
        db = get_db()
        db.execute("DELETE FROM sessions WHERE token = ?", (token,))
        db.commit()
    return jsonify({"ok": True})


@app.route("/api/me", methods=["GET"])
@require_auth()
def api_me():
    db = get_db()
    uid = g.user["id"]
    subs = [
        dict(r)
        for r in db.execute(
            "SELECT * FROM submissions WHERE user_id = ? ORDER BY updated_at DESC", (uid,)
        ).fetchall()
    ]
    diags = [
        dict(r)
        for r in db.execute(
            "SELECT * FROM diagrams WHERE user_id = ? ORDER BY updated_at DESC", (uid,)
        ).fetchall()
    ]
    return jsonify({"user": g.user, "submissions": subs, "diagrams": diags})


# --- Custom Exercises (readable by all logged-in users) ---
@app.route("/api/custom-exercises", methods=["GET"])
@require_auth()
def api_get_custom_exercises():
    db = get_db()
    rows = db.execute("SELECT * FROM custom_exercises ORDER BY created_at ASC").fetchall()
    items = []
    for r in rows:
        items.append(
            {
                "id": r["id"],
                "moduleId": r["module_id"],
                "type": "code",
                "isCustom": True,
                "title": r["title"],
                "prompt": r["prompt"],
                "sampleInput": r["sample_input"],
                "starterCode": r["starter_code"],
                "hint": r["hint"],
                "solution": r["solution"],
                "tests": json.loads(r["tests_json"]),
                "xp": r["xp"],
            }
        )
    return jsonify({"exercises": items})


# --- Student Submissions ---
@app.route("/api/submissions", methods=["POST"])
@require_auth()
def api_save_submission():
    data = request.get_json(silent=True) or {}
    ex_id = (data.get("exercise_id") or "").strip()
    mod_id = (data.get("module_id") or "").strip()
    ex_title = (data.get("exercise_title") or "").strip()
    code = data.get("code") or ""
    passed = 1 if data.get("passed") else 0
    score_text = data.get("score_text") or ""
    xp = int(data.get("xp_awarded") or 0) if passed else 0

    if not ex_id or not mod_id:
        return jsonify({"error": "Datos de ejercicio incompletos."}), 400

    db = get_db()
    existing = db.execute(
        "SELECT id, passed, xp_awarded, teacher_feedback FROM submissions WHERE user_id = ? AND exercise_id = ?",
        (g.user["id"], ex_id),
    ).fetchone()

    ts = now_iso()
    if existing:
        final_passed = 1 if (passed or existing["passed"]) else 0
        final_xp = max(xp, existing["xp_awarded"])
        db.execute(
            """
            UPDATE submissions
            SET code = ?, passed = ?, score_text = ?, xp_awarded = ?, updated_at = ?
            WHERE id = ?
            """,
            (code, final_passed, score_text, final_xp, ts, existing["id"]),
        )
    else:
        db.execute(
            """
            INSERT INTO submissions
              (user_id, exercise_id, module_id, exercise_title, code, passed, score_text, xp_awarded, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (g.user["id"], ex_id, mod_id, ex_title, code, passed, score_text, xp, ts),
        )
    db.commit()
    return jsonify({"ok": True})


# --- Diagrams ---
@app.route("/api/diagrams", methods=["GET"])
@require_auth()
def api_list_diagrams():
    db = get_db()
    rows = db.execute(
        "SELECT * FROM diagrams WHERE user_id = ? ORDER BY updated_at DESC", (g.user["id"],)
    ).fetchall()
    return jsonify({"diagrams": [dict(r) for r in rows]})


@app.route("/api/diagrams", methods=["POST"])
@require_auth()
def api_save_diagram():
    data = request.get_json(silent=True) or {}
    diag_id = data.get("id")
    title = (data.get("title") or "Mi diagrama de flujo").strip()
    nodes = data.get("nodes") or []
    edges = data.get("edges") or []
    validation_ok = 1 if data.get("validation_ok") else 0
    validation_summary = data.get("validation_summary") or ""
    ts = now_iso()

    db = get_db()
    if diag_id:
        row = db.execute("SELECT id FROM diagrams WHERE id = ? AND user_id = ?", (diag_id, g.user["id"])).fetchone()
        if not row:
            return jsonify({"error": "Diagrama no encontrado."}), 404
        db.execute(
            """
            UPDATE diagrams
            SET title = ?, nodes_json = ?, edges_json = ?, validation_ok = ?, validation_summary = ?, updated_at = ?
            WHERE id = ?
            """,
            (title, json.dumps(nodes), json.dumps(edges), validation_ok, validation_summary, ts, diag_id),
        )
        db.commit()
        return jsonify({"ok": True, "id": diag_id})
    else:
        cur = db.execute(
            """
            INSERT INTO diagrams
              (user_id, title, nodes_json, edges_json, validation_ok, validation_summary, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (g.user["id"], title, json.dumps(nodes), json.dumps(edges), validation_ok, validation_summary, ts),
        )
        db.commit()
        return jsonify({"ok": True, "id": cur.lastrowid})


@app.route("/api/diagrams/<int:diag_id>", methods=["DELETE"])
@require_auth()
def api_delete_diagram(diag_id):
    db = get_db()
    db.execute("DELETE FROM diagrams WHERE id = ? AND user_id = ?", (diag_id, g.user["id"]))
    db.commit()
    return jsonify({"ok": True})


# --- Teacher Endpoints ---
@app.route("/api/teacher/overview", methods=["GET"])
@require_auth(role="teacher")
def api_teacher_overview():
    db = get_db()
    students = [
        dict(r)
        for r in db.execute(
            """
            SELECT u.id, u.name, u.email, u.created_at,
                   COALESCE(SUM(CASE WHEN s.passed = 1 THEN 1 ELSE 0 END), 0) AS completed_count,
                   COALESCE(SUM(s.xp_awarded), 0) AS total_xp,
                   (SELECT COUNT(*) FROM diagrams d WHERE d.user_id = u.id) AS diagrams_count
            FROM users u
            LEFT JOIN submissions s ON s.user_id = u.id
            WHERE u.role = 'student'
            GROUP BY u.id
            ORDER BY total_xp DESC, u.name ASC
            """
        ).fetchall()
    ]

    submissions = [
        dict(r)
        for r in db.execute(
            """
            SELECT s.*, u.name AS student_name, u.email AS student_email
            FROM submissions s
            JOIN users u ON u.id = s.user_id
            ORDER BY s.updated_at DESC
            """
        ).fetchall()
    ]

    diagrams = [
        dict(r)
        for r in db.execute(
            """
            SELECT d.*, u.name AS student_name, u.email AS student_email
            FROM diagrams d
            JOIN users u ON u.id = d.user_id
            ORDER BY d.updated_at DESC
            """
        ).fetchall()
    ]

    custom_ex = [
        dict(r) for r in db.execute("SELECT * FROM custom_exercises ORDER BY created_at DESC").fetchall()
    ]

    return jsonify(
        {
            "students": students,
            "submissions": submissions,
            "diagrams": diagrams,
            "custom_exercises": custom_ex,
        }
    )


@app.route("/api/teacher/feedback/submission/<int:sub_id>", methods=["POST"])
@require_auth(role="teacher")
def api_feedback_submission(sub_id):
    data = request.get_json(silent=True) or {}
    feedback = (data.get("feedback") or "").strip()
    db = get_db()
    db.execute("UPDATE submissions SET teacher_feedback = ? WHERE id = ?", (feedback, sub_id))
    db.commit()
    return jsonify({"ok": True})


@app.route("/api/teacher/feedback/diagram/<int:diag_id>", methods=["POST"])
@require_auth(role="teacher")
def api_feedback_diagram(diag_id):
    data = request.get_json(silent=True) or {}
    feedback = (data.get("feedback") or "").strip()
    db = get_db()
    db.execute("UPDATE diagrams SET teacher_feedback = ? WHERE id = ?", (feedback, diag_id))
    db.commit()
    return jsonify({"ok": True})


@app.route("/api/teacher/exercises", methods=["POST"])
@require_auth(role="teacher")
def api_create_exercise():
    data = request.get_json(silent=True) or {}
    module_id = (data.get("module_id") or "mod-2").strip()
    title = (data.get("title") or "").strip()
    prompt = (data.get("prompt") or "").strip()
    sample_input = data.get("sample_input") or ""
    starter_code = data.get("starter_code") or "INICIO\n  // Escribe tu solución\nFIN"
    hint = data.get("hint") or ""
    solution = data.get("solution") or ""
    tests = data.get("tests") or []
    xp = int(data.get("xp") or 80)

    if not title or not prompt or not tests:
        return jsonify({"error": "Debes incluir título, enunciado y al menos un caso de prueba."}), 400

    ex_id = "custom-" + secrets.token_hex(4)
    db = get_db()
    db.execute(
        """
        INSERT INTO custom_exercises
          (id, module_id, title, prompt, sample_input, starter_code, hint, solution, tests_json, xp, created_by, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            ex_id,
            module_id,
            title,
            prompt,
            sample_input,
            starter_code,
            hint,
            solution,
            json.dumps(tests),
            xp,
            g.user["id"],
            now_iso(),
        ),
    )
    db.commit()
    return jsonify({"ok": True, "id": ex_id})


@app.route("/api/teacher/exercises/<ex_id>", methods=["DELETE"])
@require_auth(role="teacher")
def api_delete_exercise(ex_id):
    db = get_db()
    db.execute("DELETE FROM custom_exercises WHERE id = ?", (ex_id,))
    db.commit()
    return jsonify({"ok": True})


init_db()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8080, debug=False)
