import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";

import UserLayout from "../../layouts/UserLayout";
import Loader from "../../components/common/Loader";
import { EmptyState } from "../../components/common/StateViews";
import { userService } from "../../services/userService";
import { formatDate } from "../../utils/formatters";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await userService.getNotifications();
      setNotifications(res?.notifications || []);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    await userService.markNotificationRead(id).catch(() => {});
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
  };

  const handleMarkAllRead = async () => {
    await userService.markAllNotificationsRead().catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <UserLayout
      title="Notifications"
      subtitle="Order updates, shipping tracking alerts, and platform messages."
      breadcrumbs={[{ label: "Notifications" }]}
    >
      {loading ? (
        <Loader label="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Notifications about your orders, payments, and shipments will appear here."
        />
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#164C3A] hover:underline"
            >
              <CheckCheck size={15} /> Mark All Read
            </button>
          </div>

          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`rounded-2xl border p-4 flex items-start justify-between gap-4 ${
                  n.isRead
                    ? "bg-white border-[#E8E5DC]"
                    : "bg-[#E8F0EB]/50 border-[#164C3A]/30"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <strong className="text-sm text-[#242A25]">{n.title}</strong>
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-[#B85C38]" />
                    )}
                  </div>
                  <p className="text-sm text-[#73796F]">{n.message}</p>
                  <span className="text-xs text-[#73796F] block">{formatDate(n.createdAt)}</span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {n.link && (
                    <Link
                      to={n.link}
                      onClick={() => handleMarkRead(n._id)}
                      className="text-xs font-semibold text-[#164C3A] hover:underline"
                    >
                      Open
                    </Link>
                  )}
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n._id)}
                      className="text-xs text-[#73796F] hover:text-[#242A25]"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </UserLayout>
  );
}

export default Notifications;
