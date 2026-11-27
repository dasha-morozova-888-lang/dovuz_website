import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import "../../styles/dashboard.css";
import { getTeacherDashboard } from "../../api/usersApi";
import { createLesson } from "../../api/coursesApi";
import { gradeHomework } from "../../api/learningApi";

const TeacherDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("homework");
  const [works, setWorks] = useState([]);
  const [courses, setCourses] = useState([]);

  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [theory, setTheory] = useState("");
  const [taskInstruction, setTaskInstruction] = useState("");

  useEffect(() => {
    if (!user) return;
    getTeacherDashboard(user.user_id).then((data) => {
      setWorks(data.pendingWorks || []);
      setCourses(data.courses || []);
      if (data.courses?.length > 0) {
        setSelectedCourseId(data.courses[0].course_id);
      }
    });
  }, [user]);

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
  };

  return (
    <div className="dashboard_container">
      <h1>Кабинет преподавателя: {user?.last_name} {user?.first_name}</h1>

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
              <HomeworkCard key={work.works_student_id} work={work} onGrade={handleGradeWork} />
            ))
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
          <div className="cards_list">
            {courses.map((course) => (
              <div key={course.course_id} className="dash_card">
                <h3>{course.title}</h3>
                <p>Возрастная категория: {course.age_group} • Длительность: {course.duration} нед.</p>
              </div>
            ))}
          </div>

          <form className="dash_card admin_form" onSubmit={handleAddLesson}>
            <h3>Добавить занятие в курс</h3>
            <select
              className="group_select"
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
            >
              {courses.map((c) => (
                <option key={c.course_id} value={c.course_id}>{c.title}</option>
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
              style={{ padding: "12px", borderRadius: "12px", border: "1px solid #484848" }}
              required
            />
            <textarea
              rows="3"
              placeholder="Постановка практического задания"
              value={taskInstruction}
              onChange={(e) => setTaskInstruction(e.target.value)}
              style={{ padding: "12px", borderRadius: "12px", border: "1px solid #484848" }}
            />
            <button type="submit" className="btn_primary">Опубликовать занятие</button>
          </form>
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
      <h3>Слушатель: {work.student_name} • Урок №{work.lesson_num}</h3>
      <p className="work_text">Ответ: {work.student_answer || "Прикреплён файл"}</p>
      {work.file_url && <a href={work.file_url} target="_blank" rel="noreferrer">Открыть файл работы</a>}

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
        <button className="btn_lime" onClick={() => onGrade(work.works_student_id, score, comment)}>
          Сохранить оценку
        </button>
      </div>
    </div>
  );
};

export default TeacherDashboard;