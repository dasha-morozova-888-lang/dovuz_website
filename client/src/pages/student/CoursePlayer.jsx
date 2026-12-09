import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "../../styles/dashboard.css";
import { getCourseStructure } from "../../api/coursesApi";
import { submitHomework } from "../../api/learningApi";
import axiosClient from "../../api/axiosClient";

const CoursePlayer = () => {
  const { courseId } = useParams();
  const { user } = useAuth();
  const [modules, setModules] = useState([]);
  const [activeLesson, setActiveLesson] = useState(null);
  const [answerText, setAnswerText] = useState("");
  const [rating, setRating] = useState(5);
  const [fbComment, setFbComment] = useState("");

  const handleSendFeedback = async (e) => {
    e.preventDefault();
    await axiosClient.post("/feedbacks", {
      lesson_id: activeLesson.lesson_id,
      rating: Number(rating),
      comment: fbComment,
    });
    alert("Спасибо за обратную связь!");
    setFbComment("");
  };

  useEffect(() => {
    getCourseStructure(courseId, user?.user_id).then((data) => {
    setModules(data || []);
    if (data?.[0]?.lessons?.length > 0) setActiveLesson(data.lessons);
    });
  }, [courseId, user]);

  const handleSendHomework = async (e) => {
    e.preventDefault();
    await submitHomework({
        lesson_id: activeLesson.lesson_id,
        user_id: user.user_id,
        student_answer: answerText,
    });
    setAnswerText("");
    alert("Домашнее задание отправлено преподавателю на проверку!");
  };

  return (
    <div className="dashboard_container" style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "24px" }}>
      <div className="dash_card">
        <h3>Программа курса</h3>
        {modules.map((mod) => (
          <div key={mod.module_id} style={{ marginTop: "14px" }}>
            <strong>Модуль {mod.module_num}: {mod.title} {mod.is_locked && "🔒"}</strong>
            {!mod.is_locked && mod.lessons?.map((les) => (
              <div
                key={les.lesson_id}
                onClick={() => setActiveLesson(les)}
                style={{ padding: "6px 0", cursor: "pointer", color: activeLesson?.lesson_id === les.lesson_id ? "#4635C9" : "#222" }}
              >
                Урок {les.lesson_num} {les.is_completed ? "✅" : ""}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="dash_card">
        {activeLesson ? (
          <>
            <h2>Урок №{activeLesson.lesson_num}</h2>
            <p style={{ margin: "16px 0", lineHeight: 1.6 }}>{activeLesson.theory}</p>

            {activeLesson.test_id && (
              <Link to={`/test/${activeLesson.test_id}`} className="btn_lime" style={{ marginBottom: "20px" }}>
                Пройти тест по уроку
              </Link>
            )}

            <form onSubmit={handleSendHomework} className="admin_form">
              <h4>Практическое задание</h4>
              <textarea
                rows="4"
                placeholder="Введите решение или ссылку на файл..."
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                style={{ padding: "12px", borderRadius: "12px", border: "1px solid #484848" }}
                required
              />
              <button type="submit" className="btn_primary">Отправить на проверку</button>
            </form>
            <form onSubmit={handleSendFeedback} style={{ marginTop: "20px", paddingTop: "16px", borderTop: "1px solid #e5e7eb" }}>
            <h4>Оцените занятие</h4>
            <div className="inline_form" style={{ marginTop: "8px" }}>
              <select className="group_select" value={rating} onChange={(e) => setRating(e.target.value)}>
                <option value={5}>5 — Отлично</option>
                <option value={4}>4 — Хорошо</option>
                <option value={3}>3 — Нормально</option>
                <option value={2}>2 — Сложно</option>
                <option value={1}>1 — Непонятно</option>
              </select>
              <input placeholder="Ваш отзыв по уроку" value={fbComment} onChange={(e) => setFbComment(e.target.value)} />
              <button type="submit" className="tab">Отправить отзыв</button>
            </div>
          </form>
          </>
        ) : (
          <p>Выберите доступный урок слева</p>
        )}
      </div>
    </div>
  );
};

export default CoursePlayer;
