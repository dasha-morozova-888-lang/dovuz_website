import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getTestById, submitTest } from "../../api/learningApi";
import "../../styles/dashboard.css";

const TestRunner = () => {
  const { testId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getTestById(testId)
      .then((data) => {
        setQuestions(data.questions || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Ошибка загрузки теста:", err);
        setLoading(false);
      });
  }, [testId]);

  const handleSubmitTest = async () => {
    try {
      const data = await submitTest(testId, user.user_id, answers);
      setResult(data);
    } catch (err) {
      console.error("Ошибка отправки теста:", err);
      alert("Не удалось отправить ответы теста.");
    }
  };

  if (loading) {
    return (
      <div className="dashboard_container">
        <p>Загрузка вопросов теста...</p>
      </div>
    );
  }

  return (
    <div className="dashboard_container">
      <h1>Тестирование</h1>

      {result ? (
        <div className="dash_card">
          <h2>Ваш результат: {result.score_percent}%</h2>
          <p style={{ marginTop: "8px" }}>
            {result.passed
              ? "Тест успешно сдан! Доступ к следующему этапу открыт."
              : "Порог 70% не пройден, попробуйте пройти тест ещё раз."}
          </p>
          <button
            type="button"
            className="btn_primary"
            style={{ marginTop: "16px" }}
            onClick={() => navigate(-1)}
          >
            Вернуться к уроку
          </button>
        </div>
      ) : (
        <div className="cards_list">
          {questions.length === 0 ? (
            <p className="empty_msg">В этом тесте пока нет вопросов.</p>
          ) : (
            questions.map((q, i) => (
              <div key={q.question_id} className="dash_card">
                <h3>
                  {i + 1}. {q.question_text}
                </h3>
                {q.options?.map((opt) => (
                  <label
                    key={opt.option_id}
                    style={{ display: "block", marginTop: "10px", cursor: "pointer" }}
                  >
                    <input
                      type="radio"
                      name={`q_${q.question_id}`}
                      checked={answers[q.question_id] === opt.option_id}
                      onChange={() =>
                        setAnswers({ ...answers, [q.question_id]: opt.option_id })
                      }
                    />{" "}
                    {opt.option_text}
                  </label>
                ))}
              </div>
            ))
          )}

          {questions.length > 0 && (
            <button type="button" className="btn_lime" onClick={handleSubmitTest}>
              Завершить тест
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default TestRunner;
