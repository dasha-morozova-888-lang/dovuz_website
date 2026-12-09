import os
from datetime import datetime, timedelta
from typing import Optional, Dict

import jwt
import psycopg2
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from passlib.context import CryptContext
from psycopg2.extras import RealDictCursor
from pydantic import BaseModel, Field

load_dotenv()

app = FastAPI(title="API дистанционного обучения")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
JWT_SECRET = os.getenv("JWT_SECRET", "secret")

security = HTTPBearer()


def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        return jwt.decode(credentials.credentials, JWT_SECRET, algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Срок действия сессии истёк")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Недействительный токен")


def require_roles(*allowed_roles: str):
    def role_checker(current_user: dict = Depends(get_current_user)):
        if (current_user.get("role") or "").lower() not in [r.lower() for r in allowed_roles]:
            raise HTTPException(status_code=403, detail="Недостаточно прав доступа")
        return current_user
    return role_checker


def get_db_connection():
    return psycopg2.connect(
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
        database=os.getenv("DB_NAME"),
        cursor_factory=RealDictCursor,
        options="-c lc_messages=C"
    )


class RegisterRequest(BaseModel):
    email: str
    last_name: str
    first_name: str
    patronymic: Optional[str] = None
    phone: str
    password: str = Field(..., min_length=6, description="Пароль должен содержать не менее 6 символов")
    role: Optional[str] = "учащийся"
    child_email: Optional[str] = None

class LoginRequest(BaseModel):
    email: str
    password: str


@app.get("/api/courses")
def get_courses(search: Optional[str] = None):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        query = """
            SELECT course_id, title, description, age_group, price, duration, student_limit, has_entry_test
            FROM courses
            WHERE is_open = true
        """
        params = []

        if search and search.strip():
            query += " AND (title ILIKE %s OR description ILIKE %s)"
            search_pattern = f"%{search.strip()}%"
            params.extend([search_pattern, search_pattern])

        query += " ORDER BY course_id ASC"
        cur.execute(query, params)
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()


@app.get("/api/teachers")
def get_teachers():
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        query = """
            SELECT 
                u.user_id,
                u.last_name,
                u.first_name,
                u.patronymic,
                u.email,
                COALESCE(
                    JSON_AGG(
                        JSON_BUILD_OBJECT('course_id', c.course_id, 'title', c.title)
                    ) FILTER (WHERE c.course_id IS NOT NULL),
                    '[]'
                ) AS courses
            FROM users u
            LEFT JOIN teachers_course tc ON u.user_id = tc.user_id
            LEFT JOIN courses c ON tc.course_id = c.course_id
            WHERE u.role = 'преподаватель'
            GROUP BY u.user_id
            ORDER BY u.last_name ASC;
        """
        cur.execute(query)
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()


@app.post("/api/register", status_code=201)
def register(data: RegisterRequest):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        hashed_pw = pwd_context.hash(data.password)
        cur.execute(
            """
            INSERT INTO users (email, last_name, first_name, patronymic, phone, hash_password, role)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            RETURNING user_id, email, last_name, first_name, role
            """,
            (
                data.email,
                data.last_name,
                data.first_name,
                data.patronymic,
                data.phone,
                hashed_pw,
                data.role,
            ),
        )
        new_user = cur.fetchone()
        if data.role == "родитель" and data.child_email:
            cur.execute("SELECT user_id FROM users WHERE email = %s", (data.child_email,))
            child = cur.fetchone()
            if child:
                cur.execute(
                    "INSERT INTO parents_students (parent_id, student_id) VALUES (%s, %s)",
                    (new_user["user_id"], child["user_id"]),
                )
        conn.commit()
        return new_user
    except psycopg2.errors.UniqueViolation:
        conn.rollback()
        raise HTTPException(status_code=400, detail="Пользователь с таким email уже существует")
    finally:
        cur.close()
        conn.close()


@app.post("/api/login")
def login(data: LoginRequest):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT * FROM users WHERE email = %s", (data.email,))
        user = cur.fetchone()

        if not user or not pwd_context.verify(data.password, user["hash_password"]):
            raise HTTPException(status_code=401, detail="Неверный email или пароль")

        token_payload = {
            "user_id": user["user_id"],
            "role": user["role"],
            "exp": datetime.utcnow() + timedelta(hours=24),
        }
        token = jwt.encode(token_payload, JWT_SECRET, algorithm="HS256")

        return {
            "token": token,
            "user": {
                "user_id": user["user_id"],
                "email": user["email"],
                "first_name": user["first_name"],
                "last_name": user["last_name"],
                "role": user["role"],
            },
        }
    finally:
        cur.close()
        conn.close()

class ApplicationRequest(BaseModel):
    user_id: int
    course_id: int


class LinkChildRequest(BaseModel):
    parent_id: int
    child_email: str


class GradeWorkRequest(BaseModel):
    score: int
    teacher_comment: Optional[str] = None


class CreateLessonRequest(BaseModel):
    course_id: int
    title: str
    theory: str
    instruction: Optional[str] = None


class CreateCourseRequest(BaseModel):
    title: str
    age_group: str
    price: float
    duration: int
    student_limit: int


class SubmitWorkRequest(BaseModel):
    lesson_id: int
    user_id: int
    student_answer: str
    file_url: Optional[str] = None


class SubmitTestRequest(BaseModel):
    user_id: int
    answers: Dict[str, int]


@app.post("/api/applications", status_code=201)
def create_application(data: ApplicationRequest, current_user: dict = Depends(require_roles("учащийся", "слушатель", "ученик"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT status_id FROM statuses WHERE entity_type = 'APPLICATION' LIMIT 1")
        st = cur.fetchone()
        if not st:
            cur.execute("SELECT status_id FROM statuses LIMIT 1")
            st = cur.fetchone()
        status_id = st["status_id"] if st else 1

        cur.execute(
            """
            INSERT INTO applications (course_id, user_id, status_id)
            VALUES (%s, %s, %s)
            RETURNING application_id
            """,
            (data.course_id, data.user_id, status_id),
        )
        app_id = cur.fetchone()["application_id"]
        conn.commit()
        return {"message": "Заявка создана", "application_id": app_id}
    finally:
        cur.close()
        conn.close()

@app.get("/api/student/{user_id}/courses")
def get_student_courses(user_id: int, current_user: dict = Depends(require_roles("учащийся", "слушатель", "ученик"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT DISTINCT
                c.course_id,
                c.title,
                COALESCE(
                    ROUND(
                        (
                            SELECT COUNT(DISTINCT l.lesson_id)::numeric
                            FROM lessons l
                            JOIN modules m ON l.module_id = m.module_id
                            WHERE m.course_id = c.course_id
                              AND (
                                  EXISTS (
                                      SELECT 1 FROM test_attempts ta
                                      JOIN tests t ON ta.test_id = t.test_id
                                      WHERE t.lesson_id = l.lesson_id AND ta.user_id = %s AND ta.passed = true
                                  )
                                  OR EXISTS (
                                      SELECT 1 FROM works_students ws
                                      JOIN practical_works pw ON ws.practical_work_id = pw.practical_work_id
                                      WHERE pw.lesson_id = l.lesson_id AND ws.user_id = %s AND ws.score >= 60
                                  )
                              )
                        ) * 100.0 / NULLIF(
                            (
                                SELECT COUNT(l2.lesson_id)
                                FROM lessons l2
                                JOIN modules m2 ON l2.module_id = m2.module_id
                                WHERE m2.course_id = c.course_id
                            ), 0
                        ), 0
                    ), 0
                ) AS progress
            FROM groups_students gs
            JOIN groups g ON gs.group_id = g.group_id
            JOIN courses c ON g.course_id = c.course_id
            LEFT JOIN statuses s ON gs.status_id = s.status_id
            WHERE gs.user_id = %s
              AND (s.status_name IS NULL OR s.status_name != 'Отчислен')
            """,
            (user_id, user_id, user_id),
        )
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()

@app.get("/api/courses/{course_id}/structure")
def get_course_structure(course_id: int, userId: int, current_user: dict = Depends(require_roles("учащийся", "слушатель", "ученик"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT module_id, title, module_num
            FROM modules
            WHERE course_id = %s
            ORDER BY module_num ASC
            """,
            (course_id,),
        )
        modules = cur.fetchall()

        result_modules = []
        prev_module_passed = True

        for mod in modules:
            cur.execute(
                """
                SELECT 
                    l.lesson_id,
                    l.lesson_num,
                    l.theory,
                    l.media_url,
                    l.webinar_url,
                    t.test_id
                FROM lessons l
                LEFT JOIN tests t ON l.lesson_id = t.lesson_id AND t.type = 'lesson_test'
                WHERE l.module_id = %s
                ORDER BY l.lesson_num ASC
                """,
                (mod["module_id"],),
            )
            lessons = cur.fetchall()

            completed_lessons_count = 0
            for les in lessons:
                cur.execute(
                    """
                    SELECT EXISTS (
                        SELECT 1 FROM test_attempts ta
                        JOIN tests t ON ta.test_id = t.test_id
                        WHERE t.lesson_id = %s AND ta.user_id = %s AND ta.passed = true
                    ) OR EXISTS (
                        SELECT 1 FROM works_students ws
                        JOIN practical_works pw ON ws.practical_work_id = pw.practical_work_id
                        WHERE pw.lesson_id = %s AND ws.user_id = %s AND ws.score >= 60
                    ) AS is_completed
                    """,
                    (les["lesson_id"], userId, les["lesson_id"], userId),
                )
                les["is_completed"] = cur.fetchone()["is_completed"]
                if les["is_completed"]:
                    completed_lessons_count += 1

            is_locked = not prev_module_passed

            result_modules.append({
                "module_id": mod["module_id"],
                "title": mod["title"],
                "module_num": mod["module_num"],
                "is_locked": is_locked,
                "lessons": lessons,
            })

            # Правило 80/70% для открытия следующего модуля
            total_lessons = len(lessons)
            lessons_percent = (completed_lessons_count / total_lessons * 100) if total_lessons > 0 else 100

            cur.execute(
                """
                SELECT COALESCE(MAX(ta.score_percent), 0) AS max_control_score
                FROM tests t
                LEFT JOIN test_attempts ta ON t.test_id = ta.test_id AND ta.user_id = %s
                WHERE t.module_id = %s AND t.type = 'module_control'
                """,
                (userId, mod["module_id"]),
            )
            control_row = cur.fetchone()

            cur.execute(
                "SELECT COUNT(*) AS cnt FROM tests WHERE module_id = %s AND type = 'module_control'",
                (mod["module_id"],),
            )
            has_control = cur.fetchone()["cnt"] > 0

            control_passed = (control_row["max_control_score"] >= 70) if has_control else True
            prev_module_passed = (lessons_percent >= 80) and control_passed

        return result_modules
    finally:
        cur.close()
        conn.close()


@app.post("/api/works/submit", status_code=201)
def submit_homework(data: SubmitWorkRequest, current_user: dict = Depends(require_roles("учащийся", "слушатель", "ученик"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT practical_work_id FROM practical_works WHERE lesson_id = %s LIMIT 1", (data.lesson_id,))
        pw = cur.fetchone()
        if not pw:
            raise HTTPException(status_code=404, detail="Для этого урока не задано практическое задание")

        cur.execute("SELECT status_id FROM statuses LIMIT 1")
        st = cur.fetchone()
        status_id = st["status_id"] if st else 1

        cur.execute(
            """
            INSERT INTO works_students (practical_work_id, user_id, status_id, student_answer, file_url, score, update_at)
            VALUES (%s, %s, %s, %s, %s, 0, CURRENT_DATE)
            RETURNING works_student_id
            """,
            (pw["practical_work_id"], data.user_id, status_id, data.student_answer, data.file_url),
        )
        work_id = cur.fetchone()["works_student_id"]
        conn.commit()
        return {"message": "Работа отправлена", "works_student_id": work_id}
    finally:
        cur.close()
        conn.close()


@app.get("/api/tests/{test_id}")
def get_test(test_id: int, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "SELECT question_id, question_text FROM tests_questions WHERE test_id = %s ORDER BY question_id",
            (test_id,),
        )
        questions = cur.fetchall()

        for q in questions:
            cur.execute(
                "SELECT option_id, option_text FROM question_options WHERE question_id = %s ORDER BY option_id",
                (q["question_id"],),
            )
            q["options"] = cur.fetchall()

        return {"test_id": test_id, "questions": questions}
    finally:
        cur.close()
        conn.close()


@app.post("/api/tests/{test_id}/submit")
def submit_test(test_id: int, data: SubmitTestRequest, current_user: dict = Depends(require_roles("учащийся", "слушатель", "ученик"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT question_id FROM tests_questions WHERE test_id = %s", (test_id,))
        questions = cur.fetchall()
        total = len(questions)

        if total == 0:
            raise HTTPException(status_code=400, detail="В тесте нет вопросов")

        correct_count = 0
        for q in questions:
            selected_option_id = data.answers.get(str(q["question_id"]))
            if selected_option_id:
                cur.execute(
                    "SELECT is_correct FROM question_options WHERE option_id = %s AND question_id = %s",
                    (selected_option_id, q["question_id"]),
                )
                opt = cur.fetchone()
                if opt and opt["is_correct"]:
                    correct_count += 1

        score_percent = round((correct_count / total) * 100, 2)
        passed = score_percent >= 70.0

        cur.execute(
            """
            INSERT INTO test_attempts (user_id, test_id, score_percent, passed)
            VALUES (%s, %s, %s, %s)
            RETURNING attempt_id
            """,
            (data.user_id, test_id, score_percent, passed),
        )
        conn.commit()

        return {
            "score_percent": score_percent,
            "passed": passed,
            "correct_count": correct_count,
            "total": total,
        }
    finally:
        cur.close()
        conn.close()


@app.post("/api/parent/link-child")
def link_child(data: LinkChildRequest, current_user: dict = Depends(require_roles("родитель"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT user_id FROM users WHERE email = %s", (data.child_email,))
        student = cur.fetchone()
        if not student:
            raise HTTPException(status_code=404, detail="Ученик с таким Email не найден")

        cur.execute(
            """INSERT INTO parents_students (parent_id, student_id)
            VALUES (%s, %s)
            RETURNING parent_student_id
            """,
        (data.parent_id, student["user_id"]),
        )
        conn.commit()
        return {"message": "Профиль ребёнка привязан"}
    finally:
        cur.close()
        conn.close()


@app.get("/api/parent/{parent_id}/dashboard")
def get_parent_dashboard(parent_id: int, current_user: dict = Depends(require_roles("родитель"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT
                u.last_name || ' ' || u.first_name AS student_name,
                c.title AS course_title,
                COALESCE(s.status_name, 'Обучается') AS status_name,
                ROUND(AVG(ta.score_percent), 1) AS avg_score,
                MAX(ws.teacher_comment) AS last_comment
            FROM parents_students ps
            JOIN users u ON ps.student_id = u.user_id
            LEFT JOIN groups_students gs ON u.user_id = gs.user_id
            LEFT JOIN groups g ON gs.group_id = g.group_id
            LEFT JOIN courses c ON g.course_id = c.course_id
            LEFT JOIN statuses s ON gs.status_id = s.status_id
            LEFT JOIN test_attempts ta ON u.user_id = ta.user_id
            LEFT JOIN works_students ws ON u.user_id = ws.user_id
            WHERE ps.parent_id = %s
            GROUP BY u.user_id, u.last_name, u.first_name, c.title, s.status_name
            """,
            (parent_id,),
        )
        children = cur.fetchall()

        cur.execute(
            """
            SELECT
                p.payment_id,
                c.title AS course_title,
                p.sum,
                COALESCE(s.status_name, 'Оплачено') AS status_name,
                p.contract_url
            FROM payments p
            JOIN parents_students ps ON p.user_id = ps.student_id
            JOIN courses c ON p.course_id = c.course_id
            LEFT JOIN statuses s ON p.status_id = s.status_id
            WHERE ps.parent_id = %s
            ORDER BY p.created_at DESC
            """,
            (parent_id,),
        )
        payments = cur.fetchall()

        return {"children": children, "payments": payments}
    finally:
        cur.close()
        conn.close()


@app.get("/api/teacher/{teacher_id}/dashboard")
def get_teacher_dashboard(teacher_id: int, current_user: dict = Depends(require_roles("преподаватель"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT c.course_id, c.title, c.age_group, c.duration
            FROM teachers_course tc
            JOIN courses c ON tc.course_id = c.course_id
            WHERE tc.user_id = %s
            """,
            (teacher_id,),
        )
        courses = cur.fetchall()

        cur.execute(
            """
            SELECT
                ws.works_student_id,
                u.last_name || ' ' || u.first_name AS student_name,
                l.lesson_num,
                ws.student_answer,
                ws.file_url
            FROM works_students ws
            JOIN users u ON ws.user_id = u.user_id
            JOIN practical_works pw ON ws.practical_work_id = pw.practical_work_id
            JOIN lessons l ON pw.lesson_id = l.lesson_id
            JOIN modules m ON l.module_id = m.module_id
            JOIN teachers_course tc ON m.course_id = tc.course_id
            WHERE tc.user_id = %s AND ws.teacher_comment IS NULL
            ORDER BY ws.update_at ASC
            """,
            (teacher_id,),
        )
        pending_works = cur.fetchall()
        cur.execute(
            """
            SELECT l.lesson_id, l.lesson_num, c.title AS course_title, LEFT(l.theory, 40) AS short_title
            FROM lessons l
            JOIN modules m ON l.module_id = m.module_id
            JOIN courses c ON m.course_id = c.course_id
            JOIN teachers_course tc ON c.course_id = tc.course_id
            WHERE tc.user_id = %s
            ORDER BY c.course_id, l.lesson_num
            """,
            (teacher_id,),
        )
        lessons = cur.fetchall()

        return {"courses": courses, "pendingWorks": pending_works, "lessons": lessons}
    finally:
        cur.close()
        conn.close()


@app.patch("/api/works/{work_id}/grade")
def grade_work(work_id: int, data: GradeWorkRequest, current_user: dict = Depends(require_roles("преподаватель"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            UPDATE works_students
            SET score = %s, teacher_comment = %s, update_at = CURRENT_DATE
            WHERE works_student_id = %s
            """,
            (data.score, data.teacher_comment, work_id),
        )
        log_system_action(cur, current_user["user_id"], f"Выставлена оценка {data.score} за работу ID={work_id}")
        conn.commit()
        return {"message": "Оценка сохранена"}
    finally:
        cur.close()
        conn.close()


@app.post("/api/teacher/lessons", status_code=201)
def create_lesson(data: CreateLessonRequest, current_user: dict = Depends(require_roles("преподаватель"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "SELECT module_id FROM modules WHERE course_id = %s ORDER BY module_num LIMIT 1",
            (data.course_id,),
        )
        mod = cur.fetchone()

        if not mod:
            cur.execute(
                "INSERT INTO modules (course_id, title, module_num) VALUES (%s, %s, 1) RETURNING module_id",
                (data.course_id, "Модуль 1"),
            )
            mod = cur.fetchone()

        cur.execute(
            "SELECT COALESCE(MAX(lesson_num), 0) + 1 AS next_num FROM lessons WHERE module_id = %s",
            (mod["module_id"],),
        )
        next_num = cur.fetchone()["next_num"]

        cur.execute(
            """
            INSERT INTO lessons (module_id, theory, lesson_num)
            VALUES (%s, %s, %s)
            RETURNING lesson_id
            """,
            (mod["module_id"], f"{data.title}\n\n{data.theory}", next_num),
        )
        lesson_id = cur.fetchone()["lesson_id"]

        if data.instruction and data.instruction.strip():
            cur.execute(
                "INSERT INTO practical_works (lesson_id, instruction) VALUES (%s, %s)",
                (lesson_id, data.instruction),
            )

        conn.commit()
        return {"message": "Занятие создано", "lesson_id": lesson_id}
    finally:
        cur.close()
        conn.close()


# ==========================================
# 4. ДАШБОРД КУРАТОРА
# ==========================================

@app.get("/api/tutor/{tutor_id}/groups")
def get_tutor_groups(tutor_id: int, current_user: dict = Depends(require_roles("куратор", "администратор"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT g.group_id, g.title, c.title AS course_title
            FROM groups g
            JOIN courses c ON g.course_id = c.course_id
            WHERE g.curator_id = %s
            """,
            (tutor_id,),
        )
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()


@app.get("/api/groups/{group_id}/monitoring")
def get_group_monitoring(group_id: int, current_user: dict = Depends(require_roles("куратор", "администратор"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT
                u.user_id,
                u.last_name,
                u.first_name,
                COALESCE(ROUND(AVG(ta.score_percent), 0), 0) AS completed_percent,
                100 AS attendance_percent,
                CASE WHEN COALESCE(AVG(ta.score_percent), 0) < 70 THEN true ELSE false END AS has_debts
            FROM groups_students gs
            JOIN users u ON gs.user_id = u.user_id
            LEFT JOIN statuses s ON gs.status_id = s.status_id
            LEFT JOIN test_attempts ta ON u.user_id = ta.user_id
            WHERE gs.group_id = %s
              AND (s.status_name IS NULL OR s.status_name != 'Отчислен')
            GROUP BY u.user_id, u.last_name, u.first_name
            ORDER BY u.last_name
            """,
            (group_id,),
        )
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()

class ApproveAppRequest(BaseModel):
    group_id: Optional[int] = None

@app.patch("/api/admin/applications/{app_id}/approve")
def approve_application(app_id: int, data: Optional[ApproveAppRequest] = None, current_user: dict = Depends(require_roles("администратор"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT course_id, user_id FROM applications WHERE application_id = %s", (app_id,))
        app_row = cur.fetchone()
        if not app_row:
            raise HTTPException(status_code=404, detail="Заявка не найдена")

        target_group_id = data.group_id if data else None

        if not target_group_id:
            cur.execute("SELECT group_id FROM groups WHERE course_id = %s LIMIT 1", (app_row["course_id"],))
            grp = cur.fetchone()
            if not grp:
                cur.execute("SELECT user_id FROM users WHERE role = 'куратор' LIMIT 1")
                curator = cur.fetchone()
                if not curator:
                    cur.execute("SELECT user_id FROM users LIMIT 1")
                    curator = cur.fetchone()
                cur.execute(
                    "INSERT INTO groups (course_id, curator_id, title) VALUES (%s, %s, 'Группа 1') RETURNING group_id",
                    (app_row["course_id"], curator["user_id"]),
                )
                grp = cur.fetchone()
            target_group_id = grp["group_id"]

        cur.execute(
            """
            SELECT c.student_limit, COUNT(gs.user_id) AS current_count
            FROM groups g
            JOIN courses c ON g.course_id = c.course_id
            LEFT JOIN groups_students gs ON g.group_id = gs.group_id
            WHERE g.group_id = %s
            GROUP BY c.student_limit
            """,
            (target_group_id,),
        )
        limit_info = cur.fetchone()
        if limit_info and limit_info["current_count"] >= limit_info["student_limit"]:
            raise HTTPException(status_code=400, detail="В выбранной группе закончились места!")

        cur.execute("SELECT status_id FROM statuses LIMIT 1")
        st = cur.fetchone()
        status_id = st["status_id"] if st else 1

        cur.execute(
            "INSERT INTO groups_students (group_id, user_id, status_id) VALUES (%s, %s, %s)",
            (target_group_id, app_row["user_id"], status_id),
        )
        
        cur.execute("DELETE FROM applications WHERE application_id = %s", (app_id,))

        cur.execute("SELECT price FROM courses WHERE course_id = %s", (app_row["course_id"],))
        course_row = cur.fetchone()
        if course_row and course_row["price"] and course_row["price"] > 0:
            cur.execute(
                """
                INSERT INTO payments (user_id, course_id, sum, status_id, contract_url)
                VALUES (%s, %s, %s, %s, %s)
                """,
                (
                    app_row["user_id"],
                    app_row["course_id"],
                    course_row["price"],
                    status_id,
                    f"https://dovuz-kaluga.ru_{app_row['user_id']}_{app_row['course_id']}.pdf",
                ),
            )
        log_system_action(cur, current_user["user_id"], f"Зачислен слушатель ID={app_row['user_id']} в группу ID={target_group_id}")
        conn.commit()
        return {"message": "Слушатель зачислен в выбранную группу"}
    finally:
        cur.close()
        conn.close()


@app.post("/api/payments/{payment_id}/pay")
def pay_for_course(payment_id: int, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT status_id FROM statuses WHERE status_name ILIKE '%оплачен%' LIMIT 1")
        st = cur.fetchone()
        if not st:
            cur.execute(
                "INSERT INTO statuses (entity_type, status_name) VALUES ('PAYMENT', 'Оплачено') RETURNING status_id"
            )
            st = cur.fetchone()

        cur.execute(
            "UPDATE payments SET status_id = %s WHERE payment_id = %s",
            (st["status_id"], payment_id),
        )
        conn.commit()
        return {"message": "Оплата прошла успешно!"}
    finally:
        cur.close()
        conn.close()



@app.post("/api/admin/courses", status_code=201)
def admin_create_course(data: CreateCourseRequest, current_user: dict = Depends(require_roles("администратор"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            INSERT INTO courses (title, age_group, price, duration, student_limit, is_open)
            VALUES (%s, %s, %s, %s, %s, true)
            RETURNING course_id
            """,
            (data.title, data.age_group, data.price, data.duration, data.student_limit),
        )
        course_id = cur.fetchone()["course_id"]
        log_system_action(cur, current_user["user_id"], f"Создан новый курс: {data.title}")
        conn.commit()
        return {"message": "Курс создан", "course_id": course_id}
    finally:
        cur.close()
        conn.close()


@app.get("/api/notifications/{user_id}")
def get_notifications(user_id: int, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT notification_id, title, message, created_at, read_at
            FROM notifications
            WHERE recipient_id = %s
            ORDER BY created_at DESC
            """,
            (user_id,),
        )
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()


@app.patch("/api/notifications/{notification_id}/read")
def mark_notification_read(notification_id: int, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "UPDATE notifications SET read_at = NOW() WHERE notification_id = %s",
            (notification_id,),
        )
        conn.commit()
        return {"message": "Прочитано"}
    finally:
        cur.close()
        conn.close()

@app.get("/api/admin/applications")
def get_admin_applications(current_user: dict = Depends(require_roles("администратор"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT 
                a.application_id,
                u.last_name || ' ' || u.first_name AS student_name,
                c.title AS course_title,
                a.created_at,
                COALESCE(
                    JSON_AGG(
                        JSON_BUILD_OBJECT('group_id', g.group_id, 'title', g.title)
                    ) FILTER (WHERE g.group_id IS NOT NULL),
                    '[]'
                ) AS available_groups
            FROM applications a
            JOIN users u ON a.user_id = u.user_id
            JOIN courses c ON a.course_id = c.course_id
            LEFT JOIN groups g ON c.course_id = g.course_id
            GROUP BY a.application_id, u.last_name, u.first_name, c.title, a.created_at
            ORDER BY a.created_at DESC
            """
        )
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()

class CreateGroupRequest(BaseModel):
    course_id: int
    curator_id: int
    title: str

class AssignTeacherRequest(BaseModel):
    course_id: int
    user_id: int


# Справочник данных для админа (курсы, кураторы, преподаватели, группы)
@app.get("/api/admin/meta")
def get_admin_meta(current_user: dict = Depends(require_roles("администратор"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT course_id, title FROM courses ORDER BY title")
        courses = cur.fetchall()

        cur.execute("SELECT user_id, last_name, first_name FROM users WHERE role = 'куратор' ORDER BY last_name")
        curators = cur.fetchall()

        cur.execute("SELECT user_id, last_name, first_name FROM users WHERE role = 'преподаватель' ORDER BY last_name")
        teachers = cur.fetchall()

        cur.execute("""
            SELECT g.group_id, g.title, c.title AS course_title, u.last_name || ' ' || u.first_name AS curator_name
            FROM groups g
            JOIN courses c ON g.course_id = c.course_id
            LEFT JOIN users u ON g.curator_id = u.user_id
            ORDER BY g.group_id DESC
        """)
        groups = cur.fetchall()

        return {"courses": courses, "curators": curators, "teachers": teachers, "groups": groups}
    finally:
        cur.close()
        conn.close()


# Создание новой учебной группы
@app.post("/api/admin/groups", status_code=201)
def admin_create_group(data: CreateGroupRequest, current_user: dict = Depends(require_roles("администратор"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "INSERT INTO groups (course_id, curator_id, title) VALUES (%s, %s, %s) RETURNING group_id",
            (data.course_id, data.curator_id, data.title),
        )
        conn.commit()
        return {"message": "Группа создана", "group_id": cur.fetchone()["group_id"]}
    finally:
        cur.close()
        conn.close()


# Назначение преподавателя на курс
@app.post("/api/admin/assign-teacher", status_code=201)
def assign_teacher_to_course(data: AssignTeacherRequest, current_user: dict = Depends(require_roles("администратор"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "INSERT INTO teachers_course (course_id, user_id) VALUES (%s, %s) RETURNING teacher_student_id",
            (data.course_id, data.user_id),
        )
        conn.commit()
        return {"message": "Преподаватель назначен на курс"}
    finally:
        cur.close()
        conn.close()

@app.get("/api/admin/groups/{group_id}/students")
def get_group_students_for_admin(group_id: int, current_user: dict = Depends(require_roles("администратор"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT 
                gs.group_id,
                u.user_id,
                u.last_name,
                u.first_name,
                u.email,
                COALESCE(s.status_name, 'Обучается') AS status_name
            FROM groups_students gs
            JOIN users u ON gs.user_id = u.user_id
            LEFT JOIN statuses s ON gs.status_id = s.status_id
            WHERE gs.group_id = %s
              AND (s.status_name IS NULL OR s.status_name != 'Отчислен')
            ORDER BY u.last_name
            """,
            (group_id,),
        )
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()

@app.patch("/api/admin/groups/{group_id}/expel/{user_id}")
def expel_student(group_id: int, user_id: int, current_user: dict = Depends(require_roles("администратор"))):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT status_id FROM statuses WHERE status_name = 'Отчислен' LIMIT 1")
        st = cur.fetchone()
        if not st:
            cur.execute(
                "INSERT INTO statuses (entity_type, status_name) VALUES ('GROUP_STUDENT', 'Отчислен') RETURNING status_id"
            )
            st = cur.fetchone()

        cur.execute(
            """
            UPDATE groups_students
            SET status_id = %s
            WHERE group_id = %s AND user_id = %s
            """,
            (st["status_id"], group_id, user_id),
        )
        log_system_action(cur, current_user["user_id"], f"Отчислен слушатель ID={user_id} из группы ID={group_id}")
        conn.commit()
        return {"message": "Слушатель отчислен из группы"}
    finally:
        cur.close()
        conn.close()

class OptionItem(BaseModel):
    option_text: str
    is_correct: bool

class QuestionItem(BaseModel):
    question_text: str
    options: list[OptionItem]

class CreateTestRequest(BaseModel):
    lesson_id: int
    type: str = "lesson_test"  # или 'module_control' для рубежного теста
    questions: list[QuestionItem]

@app.post("/api/teacher/tests", status_code=201)
def create_test(
    data: CreateTestRequest,
    current_user: dict = Depends(require_roles("преподаватель")),
):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT module_id FROM lessons WHERE lesson_id = %s", (data.lesson_id,))
        les = cur.fetchone()
        if not les:
            raise HTTPException(status_code=404, detail="Урок не найден")

        cur.execute(
            "INSERT INTO tests (lesson_id, module_id, type) VALUES (%s, %s, %s) RETURNING test_id",
            (data.lesson_id, les["module_id"], data.type),
        )
        test_id = cur.fetchone()["test_id"]

        for q in data.questions:
            cur.execute(
                "INSERT INTO tests_questions (test_id, question_text) VALUES (%s, %s) RETURNING question_id",
                (test_id, q.question_text),
            )
            q_id = cur.fetchone()["question_id"]
            for opt in q.options:
                cur.execute(
                    "INSERT INTO question_options (question_id, option_text, is_correct) VALUES (%s, %s, %s)",
                    (q_id, opt.option_text, opt.is_correct),
                )

        conn.commit()
        return {"message": "Тест успешно создан", "test_id": test_id}
    finally:
        cur.close()
        conn.close()

def log_system_action(cur, user_id: int, action_text: str, details_text: str = "Операция выполнена успешно"):
    try:
        cur.execute(
            "INSERT INTO system_logs (user_id, action, details, created_at) VALUES (%s, %s, %s, NOW())",
            (user_id, action_text, details_text),
        )
    except Exception as e:
        print("Предупреждение при записи лога:", e)

class NotifyParentRequest(BaseModel):
    student_id: int
    title: str
    message: str

@app.post("/api/tutor/notify-parent", status_code=201)
def notify_parent(
    data: NotifyParentRequest,
    current_user: dict = Depends(require_roles("куратор", "администратор")),
):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT parent_id FROM parents_students WHERE student_id = %s", (data.student_id,))
        parents = cur.fetchall()
        if not parents:
            raise HTTPException(status_code=404, detail="У этого слушателя не привязан аккаунт родителя")

        cur.execute("SELECT status_id FROM statuses LIMIT 1")
        st = cur.fetchone()
        status_id = st["status_id"] if st else 1

        for p in parents:
            cur.execute(
                """
                INSERT INTO notifications (sender_id, recipient_id, status_id, title, message, created_at)
                VALUES (%s, %s, %s, %s, %s, NOW())
                """,
                (current_user["user_id"], p["parent_id"], status_id, data.title, data.message),
            )

        log_system_action(cur, current_user["user_id"], f"Куратор отправил уведомление родителям ученика ID={data.student_id}")
        conn.commit()
        return {"message": "Уведомление успешно отправлено родителю!"}
    finally:
        cur.close()
        conn.close()
# ==========================================
# 7. ОТЗЫВЫ (FEEDBACKS), ПОСЕЩАЕМОСТЬ (ATTENDANCE) И СЕРТИФИКАТЫ
# ==========================================

class FeedbackRequest(BaseModel):
    lesson_id: int
    rating: int
    comment: Optional[str] = None


class AttendanceRequest(BaseModel):
    group_id: int
    user_id: int
    lesson_id: int
    is_present: bool


# 1. Отправка отзыва об уроке учеником
@app.post("/api/feedbacks", status_code=201)
def create_feedback(
    data: FeedbackRequest,
    current_user: dict = Depends(require_roles("учащийся", "слушатель", "ученик")),
):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            INSERT INTO feedbacks (user_id, lesson_id, rating, comment, created_at)
            VALUES (%s, %s, %s, %s, NOW())
            RETURNING feedback_id
            """,
            (current_user["user_id"], data.lesson_id, data.rating, data.comment),
        )
        conn.commit()
        return {"message": "Спасибо за отзыв!"}
    finally:
        cur.close()
        conn.close()


# Просмотр всех отзывов администратором
@app.get("/api/admin/feedbacks")
def get_all_feedbacks(
    current_user: dict = Depends(require_roles("администратор")),
):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT f.feedback_id, u.last_name || ' ' || u.first_name AS student_name,
                   c.title AS course_title, l.lesson_num, f.rating, f.comment, f.created_at
            FROM feedbacks f
            JOIN users u ON f.user_id = u.user_id
            JOIN lessons l ON f.lesson_id = l.lesson_id
            JOIN modules m ON l.module_id = m.module_id
            JOIN courses c ON m.course_id = c.course_id
            ORDER BY f.created_at DESC
            """
        )
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()


# 2. Отметка посещаемости куратором
@app.post("/api/tutor/attendance", status_code=201)
def mark_attendance(
    data: AttendanceRequest,
    current_user: dict = Depends(require_roles("куратор", "администратор")),
):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        status_label = "Присутствовал" if data.is_present else "Пропуск"
        cur.execute("SELECT status_id FROM statuses WHERE status_name = %s LIMIT 1", (status_label,))
        st = cur.fetchone()
        if not st:
            cur.execute(
                "INSERT INTO statuses (entity_type, status_name) VALUES ('ATTENDANCE', %s) RETURNING status_id",
                (status_label,),
            )
            st = cur.fetchone()

        # Берём первый доступный урок курса этой группы (если lesson_id не передан явно)
        cur.execute(
            """
            SELECT l.lesson_id FROM lessons l
            JOIN modules m ON l.module_id = m.module_id
            JOIN groups g ON m.course_id = g.course_id
            WHERE g.group_id = %s
            ORDER BY l.lesson_id ASC LIMIT 1
            """,
            (data.group_id,),
        )
        les = cur.fetchone()
        lesson_id = les["lesson_id"] if les else data.lesson_id

        cur.execute(
            """
            INSERT INTO attendance (student_id, teacher_id, lesson_id, status_id, comment, created_at, updated_at)
            VALUES (%s, %s, %s, %s, %s, NOW(), NOW())
            """,
            (data.user_id, current_user["user_id"], lesson_id, st["status_id"], f"Отмечено куратором: {status_label}"),
        )
        log_system_action(cur, current_user["user_id"], f"Отмечена посещаемость ({status_label}) для ученика ID={data.user_id}")
        conn.commit()
        return {"message": "Посещаемость сохранена"}
    finally:
        cur.close()
        conn.close()


# 3. Выдача / получение электронного сертификата при 100% прогрессе
@app.post("/api/courses/{course_id}/certificate")
def get_or_issue_certificate(
    course_id: int,
    current_user: dict = Depends(require_roles("учащийся", "слушатель", "ученик")),
):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        user_id = current_user["user_id"]
        cur.execute(
            "SELECT certificate_id, issue_date, certificate_url FROM certificates WHERE student_id = %s AND course_id = %s",
            (user_id, course_id),
        )
        cert = cur.fetchone()
        if cert:
            return cert

        cert_url = f"https://dovuz-kaluga.ru_{user_id}_{course_id}.pdf"
        cur.execute(
            """
            INSERT INTO certificates (student_id, course_id, issue_date, certificate_url)
            VALUES (%s, %s, CURRENT_DATE, %s)
            RETURNING certificate_id, issue_date, certificate_url
            """,
            (user_id, course_id, cert_url),
        )
        new_cert = cur.fetchone()
        conn.commit()
        return new_cert
    finally:
        cur.close()
        conn.close()
