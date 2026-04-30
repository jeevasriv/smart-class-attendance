import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './NotificationCenter.css';

export default function NotificationCenter({ user_id }) {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const menuRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const res = await axios.get(`http://127.0.0.1:5000/notifications/${user_id}`);
      setNotifications(res.data);
      setUnreadCount(res.data.filter(n => !n.is_read).length);
    } catch (e) {}
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000); // Polling every 10s
    return () => clearInterval(interval);
  }, [user_id]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAsRead = async (id) => {
    try {
      await axios.post(`http://127.0.0.1:5000/notifications/read/${id}`);
      fetchNotifications();
    } catch (e) {}
  };

  return (
    <div className="notif-wrapper" ref={menuRef}>
      <button className="notif-btn" onClick={() => setIsOpen(!isOpen)}>
        <span className="notif-icon">🔔</span>
        {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
      </button>

      {isOpen && (
        <div className="notif-dropdown glass-effect">
          <div className="notif-header">
            <h3>Notifications</h3>
          </div>
          <div className="notif-list">
            {notifications.length === 0 && <p className="notif-empty">No new alerts.</p>}
            {notifications.map((n) => (
              <div 
                key={n.id} 
                className={`notif-item ${!n.is_read ? 'unread' : ''} type-${n.type}`}
                onClick={() => !n.is_read && markAsRead(n.id)}
              >
                <div className="notif-content">
                  <p className="notif-message">{n.message}</p>
                  <span className="notif-time">{new Date(n.created_at).toLocaleString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                {!n.is_read && <div className="unread-dot"></div>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
