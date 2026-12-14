import { useEffect, useState } from "react";
import { Search } from "lucide-react";

import AdminLayout from "../../layouts/AdminLayout";
import Loader from "../../components/common/Loader";
import { adminService } from "../../services/adminService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { formatDate } from "../../utils/formatters";

function AdminUsers() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [loading, setLoading] = useState(true);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await adminService.getUsers({
        q: q.trim() || undefined,
        role: role !== "all" ? role : undefined,
      });
      setUsers(res.data || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadUsers, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, role]);

  const handleToggle = async (user, field) => {
    try {
      await adminService.updateUserStatus(user._id, {
        [field]: !user[field],
        suspensionReason: field === "isSuspended" && !user.isSuspended ? "Suspended by administrator" : "",
      });
      showToast("User account status updated.");
      await loadUsers();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  return (
    <AdminLayout
      title="User Management"
      subtitle="Search customers and artisans, activate/deactivate, or suspend accounts."
    >
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-[#E8E5DC] p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#73796F]" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name, email, or phone..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#F8F6F0] text-sm"
            />
          </div>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-xl border border-[#E8E5DC] px-3.5 py-2 text-sm bg-white"
          >
            <option value="all">All Roles</option>
            <option value="customer">Customers</option>
            <option value="artisan">Artisans</option>
            <option value="admin">Admins</option>
          </select>
        </div>

        {loading ? (
          <Loader />
        ) : (
          <div className="bg-white rounded-2xl border border-[#E8E5DC] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E8E5DC] bg-[#F8F6F0] text-xs uppercase text-[#73796F]">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Joined</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EDE4]">
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td className="py-3 px-4">
                        <strong className="block">{u.fullName}</strong>
                        <span className="text-xs text-[#73796F]">{u.email} · {u.phone}</span>
                      </td>
                      <td className="py-3 px-4 capitalize font-medium">{u.accountType}</td>
                      <td className="py-3 px-4 text-xs text-[#73796F]">{formatDate(u.createdAt)}</td>
                      <td className="py-3 px-4 text-xs">
                        {u.isSuspended ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#FFF5F2] text-[#B85C38] font-semibold">
                            Suspended
                          </span>
                        ) : u.isActive ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#E8F0EB] text-[#164C3A] font-semibold">
                            Active
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-semibold">
                            Inactive
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {u.accountType !== "admin" && (
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggle(u, "isActive")}
                              className="px-3 py-1 rounded-lg border border-[#E8E5DC] text-xs font-semibold"
                            >
                              {u.isActive ? "Deactivate" : "Activate"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggle(u, "isSuspended")}
                              className="px-3 py-1 rounded-lg border border-[#B85C38]/40 text-[#B85C38] text-xs font-semibold"
                            >
                              {u.isSuspended ? "Unsuspend" : "Suspend"}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default AdminUsers;
