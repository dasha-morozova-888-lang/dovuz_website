import React, { useState, useEffect, useCallback } from "react";
import axiosClient from "../../api/axiosClient";

const NotificationBell = ({ user }) => {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  const loadNotifications = useCallback(() => {
    if (!user?.user_id) return;
    axiosClient
      .get(`/notifications/${user.user_id}`)
      .then((res) => setNotifications(res.data || []))
      .catch((err) => console.error("Ошибка загрузки уведомлений:", err));
  }, [user]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleToggle = () => {
    if (!isOpen) loadNotifications(); // обновляем список при каждом открытии колокольчика
    setIsOpen(!isOpen);
  };

  const handleMarkRead = async (id) => {
    await axiosClient.patch(`/notifications/${id}/read`);
    setNotifications((prev) =>
      prev.map((n) => (n.notification_id === id ? { ...n, read_at: new Date().toISOString() } : n))
    );
  };

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button
        type="button"
        onClick={handleToggle}
        style={{
          background: "#F5F3FF",
          border: "1px solid #484848",
          borderRadius: "50%",
          width: "40px",
          height: "40px",
          cursor: "pointer",
          position: "relative",
          fontSize: "18px",
        }}
        title="Уведомления"
      >
        🔔
        {unreadCount > 0 && (
          <span
            style={{
              position: "absolute",
              top: "-4px",
              right: "-4px",
              background: "#EF4444",
              color: "#fff",
              borderRadius: "999px",
              padding: "2px 6px",
              fontSize: "11px",
              fontWeight: "bold",
            }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: "48px",
            width: "320px",
            background: "#fff",
            border: "1px solid #484848",
            borderRadius: "16px",
            padding: "16px",
            boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
            zIndex: 1000,
          }}
        >
          <h4 style={{ margin: "0 0 12px 0" }}>Уведомления</h4>
          {notifications.length === 0 ? (
            <p style={{ fontSize: "14px", color: "#666" }}>Уведомлений пока нет</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "300px", overflowY: "auto" }}>
              {notifications.map((n) => (
                <div
                  key={n.notification_id}
                  style={{
                    padding: "10px",
                    borderRadius: "10px",
                    background: n.read_at ? "#F9FAFB" : "#ECE9FE",
                    fontSize: "13px",
                  }}
                >
                  <strong>{n.title}</strong>
                  <p style={{ margin: "4px 0" }}>{n.message}</p>
                  {!n.read_at && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n.notification_id)}
                      style={{
                        background: "none",
                        border: "none",
                        color: "#5B21B6",
                        cursor: "pointer",
                        padding: 0,
                        fontSize: "12px",
                        textDecoration: "underline",
                      }}
                    >
                      Отметить прочитанным
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
