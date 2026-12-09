import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { getTeacherDashboard } from "../../api/usersApi";
import { createLesson } from "../../api/coursesApi";
import { gradeHomework } from "../../api/learningApi";
import axiosClient from "../../api/axiosClient";
import "../../styles/dashboard.css";


const TeacherDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("homework");
  const [works, setWorks] = useState([]);
  const [courses, setCourses] = useState([]);
  const [lessons, setLessons] = useState([]);

  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [theory, setTheory] = useState("");
  const [taskInstruction, setTaskInstruction] = useState("");

  const [testLessonId, setTestLessonId] = useState("");
  const [testType, setTestType] = useState("lesson_test");
  const [questionText, setQuestionText] = useState("");
  const [opt1, setOpt1] = useState("");
  const [opt2, setOpt2] = useState("");
  const [opt3, setOpt3] = useState("");
  const [correctIdx, setCorrectIdx] = useState(0);

  const fetchDashboardData = useCallback(() => {
  if (!user) return;
  getTeacherDashboard(user.user_id)
    .then((data) => {
      setWorks(data.pendingWorks || []);
      setCourses(data.courses || []);
      setLessons(data.lessons || []);
      if (data.lessons?.length > 0) {
        setTestLessonId((prev) => prev || data.lessons[0].lesson_id);
      }
      if (data.courses?.length > 0) {
        setSelectedCourseId((prev) => prev || data.courses[0].course_id);
      }
    })
    .catch((err) => console.error("Ошибка загрузки кабинета:", err));
  }, [user]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleGradeWork = async (workId, score, comment) => {
    await gradeHomework(workId, score, comment);
    setWorks((prev) => prev.filter((w) => w.works_student_id !== workId));
  };

  const handleAddLesson = async (e) => {
    e.preventDefault();
    await createLesson({
      course_id: selectedCourseId,
      title: lessonTitle,
      theory,
      instruction: taskInstruction,
    });
    alert("Занятие и практическое задание добавлены!");
    setLessonTitle("");
    setTheory("");
    setTaskInstruction("");
    fetchDashboardData(); 
  };

  const handleCreateTest = async (e) => {
    e.preventDefault();
    if (!testLessonId) return alert("Сначала создайте хотя бы один урок!");
    const options = [opt1, opt2, opt3].map((text, index) => ({
      option_text: text,
      is_correct: index === Number(correctIdx),
    }));
    await axiosClient.post("/teacher/tests", {
      lesson_id: Number(testLessonId),
      type: testType,
      questions: [{ question_text: questionText, options }],
    });
    alert("Тест успешно привязан к уроку!");
    setQuestionText("");
    setOpt1("");
    setOpt2("");
    setOpt3("");
  };

  return (
    <div className="dashboard_container">
      <h1>
        Кабинет преподавателя: {user?.last_name} {user?.first_name}
      </h1>
      <div className="dashboard_tabs">
        <button
          className={activeTab === "homework" ? "tab active" : "tab"}
          onClick={() => setActiveTab("homework")}
        >
          Проверка домашних работ ({works.length})
        </button>
        <button
          className={activeTab === "courses" ? "tab active" : "tab"}
          onClick={() => setActiveTab("courses")}
        >
          Мои курсы и материалы
        </button>
      </div>

      {activeTab === "homework" ? (
        <div className="cards_list">
          {works.length === 0 ? (
            <p className="empty_msg">Все практические работы проверены!</p>
          ) : (
            works.map((work) => (
              <HomeworkCard
                key={work.works_student_id}
                work={work}
                onGrade={handleGradeWork}
              />
            ))
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
          <div className="cards_list">
            {courses.map((course) => (
              <div key={course.course_id} className="dash_card">
                <h3>{course.title}</h3>
                <p>
                  Возрастная категория: {course.age_group} • Длительность:{" "}
                  {course.duration} нед.
                </p>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            <form className="dash_card admin_form" onSubmit={handleAddLesson}>
              <h3>Добавить занятие в курс</h3>
              <select
                className="group_select"
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
              >
                {courses.map((c) => (
                  <option key={c.course_id} value={c.course_id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <input
                placeholder="Тема занятия"
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                required
              />
              <textarea
                rows="4"
                placeholder="Текст лекции и ссылки на схемы/вебинар"
                value={theory}
                onChange={(e) => setTheory(e.target.value)}
                style={{
                  padding: "12px",
                  borderRadius: "12px",
                  border: "1px solid #484848",
                }}
                required
              />
              <textarea
                rows="3"
                placeholder="Постановка практического задания"
                value={taskInstruction}
                onChange={(e) => setTaskInstruction(e.target.value)}
                style={{
                  padding: "12px",
                  borderRadius: "12px",
                  border: "1px solid #484848",
                }}
              />
              <button type="submit" className="btn_primary">
                Опубликовать занятие
              </button>
            </form>

            <form className="dash_card admin_form" onSubmit={handleCreateTest}>
              <h3>Создать тест к занятию</h3>
              <select
                className="group_select"
                value={testLessonId}
                onChange={(e) => setTestLessonId(e.target.value)}
                required
              >
                <option value="" disabled hidden>
                  Выберите урок
                </option>
                {lessons.map((l) => (
                  <option key={l.lesson_id} value={l.lesson_id}>
                    {l.course_title} — Урок №{l.lesson_num} ({l.short_title}...)
                  </option>
                ))}
              </select>
              <select
                className="group_select"
                value={testType}
                onChange={(e) => setTestType(e.target.value)}
              >
                <option value="lesson_test">Текущий тест по уроку</option>
                <option value="module_control">
                  Рубежный контроль модуля (порог 70%)
                </option>
              </select>
              <input
                placeholder="Текст вопроса"
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                required
              />
              <input
                placeholder="Вариант ответа 1"
                value={opt1}
                onChange={(e) => setOpt1(e.target.value)}
                required
              />
              <input
                placeholder="Вариант ответа 2"
                value={opt2}
                onChange={(e) => setOpt2(e.target.value)}
                required
              />
              <input
                placeholder="Вариант ответа 3"
                value={opt3}
                onChange={(e) => setOpt3(e.target.value)}
                required
              />
              <select
                className="group_select"
                value={correctIdx}
                onChange={(e) => setCorrectIdx(e.target.value)}
              >
                <option value={0}>Правильный ответ: Вариант 1</option>
                <option value={1}>Правильный ответ: Вариант 2</option>
                <option value={2}>Правильный ответ: Вариант 3</option>
              </select>
              <button type="submit" className="btn_lime">
                Сохранить тест
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const HomeworkCard = ({ work, onGrade }) => {
  const [score, setScore] = useState(100);
  const [comment, setComment] = useState("");
  return (
    <div className="dash_card">
      <h3>
        Слушатель: {work.student_name} • Урок №{work.lesson_num}
      </h3>
      <p className="work_text">
        Ответ: {work.student_answer || "Прикреплён файл"}
      </p>
      {work.file_url && (
        <a href={work.file_url} target="_blank" rel="noreferrer">
          Открыть файл работы
        </a>
      )}
      <div className="inline_form" style={{ marginTop: "12px" }}>
        <input
          type="number"
          min="0"
          max="100"
          value={score}
          onChange={(e) => setScore(e.target.value)}
          style={{ width: "90px" }}
        />
        <input
          type="text"
          placeholder="Комментарий или замечание на доработку"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
        <button
          className="btn_lime"
          onClick={() => onGrade(work.works_student_id, score, comment)}
        >
          Сохранить оценку
        </button>
      </div>
    </div>
  );
};

export default TeacherDashboard;