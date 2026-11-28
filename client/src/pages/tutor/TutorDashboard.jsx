import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import "../../styles/dashboard.css";
import { getTutorGroups, getGroupMonitoring } from "../../api/usersApi";

const TutorDashboard = () => {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState("");
  const [students, setStudents] = useState([]);

  useEffect(() => {
    if (!user) return;
        getTutorGroups(user.user_id).then((data) => {
        setGroups(data || []);
        if (data?.length > 0) setSelectedGroup(data.group_id);
    });
  }, [user]);

  useEffect(() => {
    if (!selectedGroup) return;
    getGroupMonitoring(selectedGroup).then((data) => setStudents(data || []));
  }, [selectedGroup]);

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
            <th>Статус (правило 80/70%)</th>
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
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TutorDashboard;
