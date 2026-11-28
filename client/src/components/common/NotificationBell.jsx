import React, { useState, useEffect } from "react";
import "../../styles/notifications.css";
import { getUserNotifications, markNotificationRead } from "../../api/usersApi";

const NotificationBell = ({ userId }) => {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!userId) return;

    getUserNotifications(userId)
    .then((data) => setNotifications(data))
    .catch((err) => console.error(err));

  }, [userId]);

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  const handleMarkAsRead = async (notificationId) => {
    try {
      await markNotificationRead(notificationId);

      setNotifications((prev) =>
        prev.map((item) =>
          item.notification_id === notificationId
            ? { ...item, read_at: new Date().toISOString() }
            : item
        )
      );
    } catch (err) {
      console.error("Ошибка при обновлении статуса уведомления:", err);
    }
  };

  return (
    <div className="notif_wrapper">
      <button
        type="button"
        className="notif_btn"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Уведомления"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
        </svg>

        {unreadCount > 0 && <span className="notif_badge">{unreadCount}</span>}
      </button>

      {isOpen && (
        <div className="notif_dropdown">
          <div className="notif_header">
            <span>Уведомления</span>
            {unreadCount > 0 && <small>Новых: {unreadCount}</small>}
          </div>

          <div className="notif_list">
            {notifications.length === 0 ? (
              <p className="notif_empty">Уведомлений пока нет</p>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.notification_id}
                  className={`notif_item ${!item.read_at ? "unread" : ""}`}
                  onClick={() => !item.read_at && handleMarkAsRead(item.notification_id)}
                >
                  <div className="notif_title">{item.title}</div>
                  <div className="notif_message">{item.message}</div>
                  <div className="notif_date">
                    {new Date(item.created_at).toLocaleString("ru-RU", {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
