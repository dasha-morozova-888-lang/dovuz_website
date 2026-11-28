import React, { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { applyForCourse } from "../../api/coursesApi";

const Catalog = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get("search") || "";
  const { user } = useAuth();

  const handleApply = async (courseId) => {
    if (!user) {
      alert("Сначала войдите в личный кабинет!");
      return;
    }
    try {
      await applyForCourse(user.user_id, courseId);
      alert("Заявка на курс успешно отправлена администратору!");
    } catch (err) {
      alert(err.response?.data?.detail || "Не удалось отправить заявку");
    }
  };

  useEffect(() => {
    const fetchCourses = async () => {
      setLoading(true);
      setError("");

      try {
        const url = searchQuery
          ? `http://localhost:5000/api/courses?search=${encodeURIComponent(searchQuery)}`
          : "http://localhost:5000/api/courses";

        const response = await fetch(url);
        if (!response.ok) {
          throw new Error("Не удалось загрузить список курсов");
        }

        const data = await response.json();
        setCourses(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, [searchQuery]); 

  const handleResetSearch = () => {
    setSearchParams({}); 
  };

  return (
    <div className="catalog-page" style={{ maxWidth: "1100px", margin: "40px auto", padding: "0 20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h2>
          {searchQuery ? `Результаты поиска по запросу «${searchQuery}»` : "Каталог курсов"}
        </h2>

        {searchQuery && (
          <button onClick={handleResetSearch} style={{ padding: "8px 14px", cursor: "pointer" }}>
            Сбросить поиск &times;
          </button>
        )}
      </div>

      {loading && <p>Загрузка курсов...</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      {!loading && !error && courses.length === 0 && (
        <p>По вашему запросу курсов не найдено.</p>
      )}

      <div
        className="courses-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          gap: "20px",
        }}
      >
        {courses.map((course) => (
          <div
            key={course.course_id}
            className="course-card"
            style={{
              border: "1px solid #ddd",
              borderRadius: "8px",
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <span style={{ fontSize: "12px", color: "#666" }}>{course.age_group}</span>
              <h3 style={{ margin: "8px 0" }}>{course.title}</h3>
              <p style={{ fontSize: "14px", color: "#444" }}>{course.description}</p>
            </div>

            <div style={{ marginTop: "15px", paddingTop: "15px", borderTop: "1px solid #eee" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                <span>Длительность: {course.duration} ч.</span>
                <strong>{Number(course.price).toLocaleString("ru-RU")} ₽</strong>
              </div>

              <button
                type="button"
                className="btn_lime"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={() => handleApply(course.course_id)}
              >
                Подать заявку
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Catalog;
