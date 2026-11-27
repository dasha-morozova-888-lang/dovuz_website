import React, { useState, useEffect } from "react";
import "../../styles/dashboard.css";
import { getAdminApplications, approveApplication, createCourse } from "../../api/coursesApi";
import axiosClient from "../../api/axiosClient";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("applications");
  const [applications, setApplications] = useState([]);
  const [newCourse, setNewCourse] = useState({
    title: "",
    age_group: "10-11 класс",
    price: "",
    duration: 12,
    student_limit: 20,
  });
  const [selectedGroups, setSelectedGroups] = useState({});
  const [meta, setMeta] = useState({ courses: [], curators: [], teachers: [], groups: [] });
  const [newGroup, setNewGroup] = useState({ course_id: "", curator_id: "", title: "" });
  const [newStaff, setNewStaff] = useState({
    last_name: "", first_name: "", patronymic: "", email: "", phone: "", password: "", role: "преподаватель",
  });
  const [assignData, setAssignData] = useState({ course_id: "", user_id: "" });

    useEffect(() => {
      getAdminApplications().then((data) => setApplications(data || []));
      axiosClient.get("/admin/meta").then((res) => setMeta(res.data));
    }, []);

    const handleApproveApp = async (appId) => {
      await axiosClient.patch(`/admin/applications/${appId}/approve`, {
      group_id: selectedGroups[appId] ? Number(selectedGroups[appId]) : null,
    });
    setApplications((prev) => prev.filter((a) => a.application_id !== appId));
      alert("Слушатель зачислен в группу!");
    };

    const handleCreateCourse = async (e) => {
      e.preventDefault();
      await createCourse(newCourse);
      alert("Курс успешно создан!");
      setNewCourse({ title: "", age_group: "10-11 класс", price: "", duration: 12, student_limit: 20 });
    };

    const [expandedGroupId, setExpandedGroupId] = useState(null);
    const [groupStudents, setGroupStudents] = useState([]);

    // Загрузка списка учеников при раскрытии группы
    const handleToggleGroupStudents = async (groupId) => {
      if (expandedGroupId === groupId) {
        setExpandedGroupId(null);
        return;
      }
      const res = await axiosClient.get(`/admin/groups/${groupId}/students`);
      setGroupStudents(res.data || []);
      setExpandedGroupId(groupId);
    };

    // Отчисление выбранного слушателя
    const handleExpelStudent = async (groupId, userId, fullName) => {
      if (!window.confirm(`Вы уверены, что хотите отчислить слушателя: ${fullName}?`)) return;
      await axiosClient.patch(`/admin/groups/${groupId}/expel/${userId}`);
      setGroupStudents((prev) => prev.filter((st) => st.user_id !== userId));
      alert("Слушатель переведён в статус «Отчислен».");
    };


    const handleCreateGroup = async (e) => {
    e.preventDefault();
    await axiosClient.post("/admin/groups", {
      course_id: Number(newGroup.course_id),
      curator_id: Number(newGroup.curator_id),
      title: newGroup.title,
    });
    alert("Учебная группа создана!");
    setNewGroup({ course_id: "", curator_id: "", title: "" });
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    await axiosClient.post("/register", newStaff);
    alert(`Сотрудник (${newStaff.role}) создан!`);
    setNewStaff({ last_name: "", first_name: "", patronymic: "", email: "", phone: "", password: "", role: "преподаватель" });
  };

  const handleAssignTeacher = async (e) => {
    e.preventDefault();
    await axiosClient.post("/admin/assign-teacher", {
      course_id: Number(assignData.course_id),
      user_id: Number(assignData.user_id),
    });
    alert("Преподаватель назначен на курс!");
    setAssignData({ course_id: "", user_id: "" });
  };
  return (
    <div className="dashboard_container">
      <h1>Панель администратора</h1>

      <div className="dashboard_tabs">
        <button
          className={activeTab === "applications" ? "tab active" : "tab"}
          onClick={() => setActiveTab("applications")}
        >
          Заявки на зачисление ({applications.length})
        </button>
        <button
          className={activeTab === "courses" ? "tab active" : "tab"}
          onClick={() => setActiveTab("courses")}
        >
          Создание курса
        </button>
        <button className={activeTab === "groups" ? "tab active" : "tab"} onClick={() => setActiveTab("groups")}>
          Учебные группы ({meta.groups.length})
        </button>
        <button className={activeTab === "staff" ? "tab active" : "tab"} onClick={() => setActiveTab("staff")}>
          Сотрудники и преподаватели
        </button>
      </div>

            {/* ВКЛАДКА 1: ЗАЯВКИ НА ЗАЧИСЛЕНИЕ */}
      {activeTab === "applications" && (
        <div className="cards_list">
          {applications.length === 0 ? (
            <p className="empty_msg">Новых заявок на зачисление нет.</p>
          ) : (
            applications.map((app) => (
              <div key={app.application_id} className="dash_card row_between">
                <div>
                  <h3>{app.student_name}</h3>
                  <p>
                    Курс: <strong>{app.course_title}</strong> • Дата:{" "}
                    {new Date(app.created_at).toLocaleDateString("ru-RU")}
                  </p>
                </div>

                <div className="inline_form">
                  <select
                    className="group_select"
                    value={selectedGroups[app.application_id] || ""}
                    onChange={(e) =>
                      setSelectedGroups({
                        ...selectedGroups,
                        [app.application_id]: e.target.value,
                      })
                    }
                  >
                    <option value="">Автовыбор группы</option>
                    {app.available_groups?.map((g) => (
                      <option key={g.group_id} value={g.group_id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                  <button
                    className="btn_lime"
                    onClick={() => handleApproveApp(app.application_id)}
                  >
                    Зачислить в группу
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ВКЛАДКА 2: СОЗДАНИЕ КУРСА */}
      {activeTab === "courses" && (
        <form className="dash_card admin_form" onSubmit={handleCreateCourse}>
          <h3>Новый учебный курс</h3>
          <input
            type="text"
            placeholder="Название дисциплины (например, Математика ЕГЭ)"
            value={newCourse.title}
            onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
            required
          />
          <input
            type="text"
            placeholder="Возрастная категория (9 класс, 10-11 класс)"
            value={newCourse.age_group}
            onChange={(e) => setNewCourse({ ...newCourse, age_group: e.target.value })}
            required
          />
          <input
            type="number"
            placeholder="Стоимость курса (₽)"
            value={newCourse.price}
            onChange={(e) => setNewCourse({ ...newCourse, price: e.target.value })}
            required
          />
          <input
            type="number"
            placeholder="Длительность (в неделях)"
            value={newCourse.duration}
            onChange={(e) => setNewCourse({ ...newCourse, duration: e.target.value })}
            required
          />
          <input
            type="number"
            placeholder="Лимит учащихся в группе"
            value={newCourse.student_limit}
            onChange={(e) => setNewCourse({ ...newCourse, student_limit: e.target.value })}
            required
          />
          <button type="submit" className="btn_primary">Создать курс</button>
        </form>
      )}

      {/* ВКЛАДКА 3: УЧЕБНЫЕ ГРУППЫ И СОСТАВ (ОТЧИСЛЕНИЕ) */}
      {activeTab === "groups" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
          <form className="dash_card admin_form" onSubmit={handleCreateGroup}>
            <h3>Сформировать новую группу</h3>
            <select
              className="group_select"
              value={newGroup.course_id}
              onChange={(e) => setNewGroup({ ...newGroup, course_id: e.target.value })}
              required
            >
              <option value="" disabled hidden>Выберите курс</option>
              {meta.courses.map((c) => (
                <option key={c.course_id} value={c.course_id}>{c.title}</option>
              ))}
            </select>
            <select
              className="group_select"
              value={newGroup.curator_id}
              onChange={(e) => setNewGroup({ ...newGroup, curator_id: e.target.value })}
              required
            >
              <option value="" disabled hidden>Назначьте куратора</option>
              {meta.curators.map((u) => (
                <option key={u.user_id} value={u.user_id}>{u.last_name} {u.first_name}</option>
              ))}
            </select>
            <input
              placeholder="Название группы (например, ПИ-101)"
              value={newGroup.title}
              onChange={(e) => setNewGroup({ ...newGroup, title: e.target.value })}
              required
            />
            <button type="submit" className="btn_primary">Создать группу</button>
          </form>

          <div className="cards_list">
            {meta.groups.map((g) => (
              <div key={g.group_id} className="dash_card">
                <div className="row_between">
                  <div>
                    <h3>Группа: {g.title}</h3>
                    <p>Курс: {g.course_title} • Куратор: {g.curator_name || "Не назначен"}</p>
                  </div>
                  <button className="tab" onClick={() => handleToggleGroupStudents(g.group_id)}>
                    {expandedGroupId === g.group_id ? "Скрыть состав" : "Состав группы"}
                  </button>
                </div>

                {expandedGroupId === g.group_id && (
                  <div style={{ marginTop: "16px", paddingTop: "12px", borderTop: "1px solid #e5e7eb" }}>
                    {groupStudents.length === 0 ? (
                      <p>В этой группе пока нет активных слушателей.</p>
                    ) : (
                      groupStudents.map((st) => (
                        <div key={st.user_id} className="row_between" style={{ padding: "8px 0" }}>
                          <span>{st.last_name} {st.first_name} ({st.email})</span>
                          <button
                            className="badge_warn"
                            style={{ border: "1px solid #484848", cursor: "pointer", padding: "6px 14px" }}
                            onClick={() => handleExpelStudent(g.group_id, st.user_id, `${st.last_name} ${st.first_name}`)}
                          >
                            Отчислить
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}


    {activeTab === "staff" && (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
        <form className="dash_card admin_form" onSubmit={handleCreateStaff}>
          <h3>Добавить сотрудника</h3>
          <select className="group_select" value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}>
            <option value="преподаватель">Преподаватель</option>
            <option value="куратор">Куратор</option>
            <option value="администратор">Администратор</option>
          </select>
          <input placeholder="Фамилия" value={newStaff.last_name} onChange={(e) => setNewStaff({ ...newStaff, last_name: e.target.value })} required />
          <input placeholder="Имя" value={newStaff.first_name} onChange={(e) => setNewStaff({ ...newStaff, first_name: e.target.value })} required />
          <input placeholder="Отчество" value={newStaff.patronymic} onChange={(e) => setNewStaff({ ...newStaff, patronymic: e.target.value })} />
          <input type="email" placeholder="Email" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} required />
          <input placeholder="Телефон" value={newStaff.phone} onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })} required />
          <input type="password" placeholder="Временный пароль" value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} required />
          <button type="submit" className="btn_primary">Создать аккаунт</button>
        </form>

        <form className="dash_card admin_form" style={{ height: "fit-content" }} onSubmit={handleAssignTeacher}>
          <h3>Назначить преподавателя на курс</h3>
          <select className="group_select" value={assignData.user_id} onChange={(e) => setAssignData({ ...assignData, user_id: e.target.value })} required>
            <option value="" disabled hidden>Выберите преподавателя</option>
            {meta.teachers.map((t) => <option key={t.user_id} value={t.user_id}>{t.last_name} {t.first_name}</option>)}
          </select>
          <select className="group_select" value={assignData.course_id} onChange={(e) => setAssignData({ ...assignData, course_id: e.target.value })} required>
            <option value="" disabled hidden>Выберите курс</option>
            {meta.courses.map((c) => <option key={c.course_id} value={c.course_id}>{c.title}</option>)}
          </select>
          <button type="submit" className="btn_lime">Привязать к курсу</button>
        </form>
      </div>
    )}
    </div>
  );
};

export default AdminDashboard;
