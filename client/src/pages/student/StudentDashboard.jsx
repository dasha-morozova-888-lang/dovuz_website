import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "../../styles/dashboard.css";
import { getStudentCourses } from "../../api/coursesApi";
import axiosClient from "../../api/axiosClient";

const StudentDashboard = () => {
  const { user } = useAuth();
  const [myCourses, setMyCourses] = useState([]);

  useEffect(() => {
    getStudentCourses(user.user_id).then((data) => setMyCourses(data));
  }, [user]);

  return (
    <div className="dashboard_container">
      <h1>Моё обучение</h1>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "24px" }}>
        <div className="cards_list">
          {myCourses.length === 0 ? (
            <p>Вы пока не записаны ни на один курс. Перейдите в каталог!</p>
          ) : (
            myCourses.map((c) => (
              <div key={c.course_id} className="dash_card row_between">
                <div>
                  <h3>{c.title}</h3>
                  <p>Прогресс: {c.progress || 0}%</p>
                </div>
                <Link to={`/course/${c.course_id}`} className="btn_primary" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>
                  Продолжить
                </Link>
                {Number(c.progress) >= 100 && (
                <button
                  className="btn_lime"
                  onClick={async () => {
                    const res = await axiosClient.post(`/courses/${c.course_id}/certificate`);
                    window.open(res.data.certificate_url, "_blank");
                  }}
                >
                  Сертификат
                </button>
              )}
              </div>
            ))
          )}
        </div>

        <div className="dash_card" style={{ backgroundColor: "#ECE9FE" }}>
          <h3>Календарь занятий</h3>
          <p>• Пн, 17:00 — Математика (Вебинар)</p>
          <p>• Ср, 18:30 — Информатика (Практика)</p>
          <p>• Сб, 12:00 — Рубежный тест модуля</p>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
