import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import "../../styles/dashboard.css";
import { getParentDashboard, linkChildAccount } from "../../api/usersApi";
import axiosClient from "../../api/axiosClient";

const ParentDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("progress");
  const [childEmail, setChildEmail] = useState("");
  const [childrenData, setChildrenData] = useState([]);
  const [payments, setPayments] = useState([]);

  const loadData = useCallback(() => {
    if (!user) return;
    getParentDashboard(user.user_id)
      .then((data) => {
        setChildrenData(data.children || []);
        setPayments(data.payments || []);
      })
      .catch((err) => console.error("Ошибка загрузки кабинета родителя:", err));
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLinkChild = async (e) => {
    e.preventDefault();
    if (!childEmail) return;
    try {
      await linkChildAccount(user.user_id, childEmail);
      setChildEmail("");
      alert("Профиль ребёнка успешно привязан!");
      loadData();
    } catch (err) {
      alert(err.response?.data?.detail || "Ученик с таким Email не найден");
    }
  };

  const handlePay = async (paymentId) => {
    try {
      await axiosClient.post(`/payments/${paymentId}/pay`);
      alert("Оплата успешно проведена! Чек сформирован.");
      loadData();
    } catch (err) {
      alert(err.response?.data?.detail || "Ошибка при проведении оплаты");
    }
  };

  return (
    <div className="dashboard_container">
      <div className="dashboard_header">
        <h1>Кабинет родителя: {user?.first_name} {user?.last_name}</h1>
        <form className="inline_form" onSubmit={handleLinkChild}>
          <input
            type="email"
            placeholder="Email ребёнка"
            value={childEmail}
            onChange={(e) => setChildEmail(e.target.value)}
            required
          />
          <button type="submit" className="btn_primary">Привязать профиль</button>
        </form>
      </div>

      <div className="dashboard_tabs">
        <button
          className={activeTab === "progress" ? "tab active" : "tab"}
          onClick={() => setActiveTab("progress")}
        >
          Успеваемость и курсы
        </button>
        <button
          className={activeTab === "payments" ? "tab active" : "tab"}
          onClick={() => setActiveTab("payments")}
        >
          Оплата и договоры
        </button>
      </div>

      {activeTab === "progress" ? (
        <div className="cards_list">
          {childrenData.length === 0 ? (
            <p className="empty_msg">Привяжите профиль ребёнка, чтобы отслеживать оценки и посещаемость.</p>
          ) : (
            childrenData.map((item, idx) => (
              <div key={idx} className="dash_card">
                <h3>{item.student_name} — {item.course_title || "Курс не назначен"}</h3>
                <p>Статус: <strong>{item.status_name}</strong></p>
                <p>Средний балл за тесты: <strong>{item.avg_score || "—"}%</strong></p>
                <p>Комментарий педагога: {item.last_comment || "Замечаний нет"}</p>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="cards_list">
          {payments.length === 0 ? (
            <p className="empty_msg">Счетов на оплату пока нет.</p>
          ) : (
            payments.map((pay) => (
              <div key={pay.payment_id} className="dash_card row_between">
                <div>
                  <h3>{pay.course_title}</h3>
                  <p>Сумма: <strong>{pay.sum} ₽</strong> • Статус: <strong>{pay.status_name}</strong></p>
                </div>
                {pay.status_name?.toLowerCase().includes("оплачен") ? (
                  <a href={pay.contract_url} target="_blank" rel="noreferrer" className="btn_lime">
                    Скачать квитанцию
                  </a>
                ) : (
                  <button className="btn_primary" onClick={() => handlePay(pay.payment_id)}>
                    Оплатить онлайн
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default ParentDashboard;