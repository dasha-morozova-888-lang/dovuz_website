import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import "../../styles/dashboard.css";
import { getTutorGroups, getGroupMonitoring } from "../../api/usersApi";
import axiosClient from "../../api/axiosClient";

const TutorDashboard = () => {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState("");
  const [students, setStudents] = useState([]);

  useEffect(() => {
    if (!user) return;
        getTutorGroups(user.user_id).then((data) => {
        setGroups(data || []);
        if (data?.length > 0) setSelectedGroup(data[0].group_id);
    });
  }, [user]);

  useEffect(() => {
    if (!selectedGroup) return;
    getGroupMonitoring(selectedGroup).then((data) => setStudents(data || []));
  }, [selectedGroup]);

  const handleNotifyParent = async (student) => {
    const defaultMsg = `Уважаемые родители! У слушателя (${student.last_name} ${student.first_name}) средний балл составляет ${student.completed_percent}% (ниже порога 70%). Просим обратить внимание на выполнение заданий.`;
    const message = window.prompt("Текст уведомления для родителя:", defaultMsg);
    if (!message) return;

    try {
      await axiosClient.post("/tutor/notify-parent", {
        student_id: student.user_id,
        title: "Предупреждение от куратора об успеваемости",
        message,
      });
      alert("Уведомление отправлено в личный кабинет родителя!");
    } catch (err) {
      alert(err.response?.data?.detail || "У ученика не привязан родитель");
    }
  };
  return (
    <div className="dashboard_container">
      <div className="dashboard_header">
        <h1>Кабинет куратора</h1>
        <select
          className="group_select"
          value={selectedGroup}
          onChange={(e) => setSelectedGroup(e.target.value)}
        >
          {groups.map((g) => (
            <option key={g.group_id} value={g.group_id}>
              Группа: {g.title} ({g.course_title})
            </option>
          ))}
        </select>
      </div>

      <table className="dash_table">
        <thead>
          <tr>
            <th>ФИО слушателя</th>
            <th>Прогресс уроков</th>
            <th>Посещаемость</th>
            <th>Статус</th>
            <th>Отправить предупреждение</th>
          </tr>
        </thead>
        <tbody>
          {students.map((st) => (
            <tr key={st.user_id}>
              <td>{st.last_name} {st.first_name}</td>
              <td>{st.completed_percent}%</td>
              <td>{st.attendance_percent}%</td>
              <td>
                <span className={st.has_debts ? "badge_warn" : "badge_ok"}>
                  {st.has_debts ? "Есть долги" : "Успевает"}
                </span>
              </td>
              <td>
                <button
                  className="tab"
                  style={{ padding: "6px 14px", fontSize: "13px" }}
                  onClick={() => handleNotifyParent(st)}
                >
                  Уведомить родителя
                </button>
              <button
                className="tab"
                style={{ padding: "6px 10px", fontSize: "12px", marginRight: "6px" }}
                onClick={async () => {
                  await axiosClient.post("/tutor/attendance", {
                    group_id: Number(selectedGroup),
                    user_id: st.user_id,
                    lesson_id: 1,
                    is_present: false,
                  });
                  alert("Пропуск зафиксирован!");
                }}
                >
                Отметить пропуск
              </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TutorDashboard;
