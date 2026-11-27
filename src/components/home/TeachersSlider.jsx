import React, { useState, useEffect } from "react";
import "../../styles/teachers.css";
import { getTeachers } from "../../api/coursesApi";

const TeachersSlider = () => {
  const [teachers, setTeachers] = useState([]);
  const [startIndex, setStartIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getTeachers()
    .then((data) => {
        setTeachers(Array.isArray(data) ? data : []);
        setLoading(false);
    })
    .catch((err) => {
        console.error(err);
        setLoading(false);
    });
  }, []);

  const visibleCount = 3;

  const handlePrev = () => {
    setStartIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setStartIndex((prev) =>
      prev + visibleCount < teachers.length ? prev + 1 : prev
    );
  };

  if (loading) {
    return (
      <section className="teachers_section">
        <h2>Педагоги</h2>
        <p>Загрузка преподавателей...</p>
      </section>
    );
  }

  if (teachers.length === 0) return null;

  const visibleTeachers = teachers.slice(startIndex, startIndex + visibleCount);

  return (
    <section className="teachers_section">
      <h2>Педагоги</h2>

      <div className="slider_wrapper">
        <button
          type="button"
          className="slider_arrow"
          onClick={handlePrev}
          disabled={startIndex === 0}
          aria-label="Предыдущий педагог"
        >
          &lt;
        </button>

        <div className="teachers_grid">
          {visibleTeachers.map((teacher) => (
            <div key={teacher.user_id} className="teacher_card">
              <div className="teacher_photo_placeholder">
                <span>
                  {teacher.last_name?.[0]}
                  {teacher.first_name?.[0]}
                </span>
              </div>

              <div className="teacher_info">
                <h3>
                  {teacher.last_name} {teacher.first_name}{" "}
                  {teacher.patronymic || ""}
                </h3>
                <p>{teacher.subjects}</p>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="slider_arrow"
          onClick={handleNext}
          disabled={startIndex + visibleCount >= teachers.length}
          aria-label="Следующий педагог"
        >
          &gt;
        </button>
      </div>
    </section>
  );
};

export default TeachersSlider;
