import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, LogOut, Trash2 } from "lucide-react";

import UserLayout from "../../layouts/UserLayout";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { authService } from "../../services/authService";
import { userService } from "../../services/userService";
import { getApiErrorMessage } from "../../services/api";

function Settings() {
  const navigate = useNavigate();
  const { user, logout, updateUser } = useAuth();
  const { showToast } = useToast();

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [changingPass, setChangingPass] = useState(false);

  const [prefs, setPrefs] = useState({
    orderUpdates: user?.notificationPreferences?.orderUpdates ?? true,
    emailAlerts: user?.notificationPreferences?.emailAlerts ?? true,
    promotions: user?.notificationPreferences?.promotions ?? false,
  });

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangingPass(true);
    try {
      await authService.changePassword(passwords);
      showToast("Password updated successfully!");
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to change password."), "error");
    } finally {
      setChangingPass(false);
    }
  };

  const handleSavePrefs = async () => {
    try {
      const updated = await userService.updateProfile({ notificationPreferences: prefs });
      updateUser(updated);
      showToast("Notification preferences saved.");
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleDeletionRequest = async () => {
    try {
      await userService.requestDeletion();
      showToast("Account deletion request submitted.", "info");
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <UserLayout
      title="Account Settings"
      subtitle="Manage your security credentials, email preferences, and account status."
      breadcrumbs={[{ label: "Settings" }]}
    >
      <div className="space-y-6">
        <form onSubmit={handleChangePassword} className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold flex items-center gap-2">
            <Lock size={18} className="text-[#164C3A]" /> Change Password
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="password"
              required
              placeholder="Current Password"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              required
              placeholder="New Strong Password"
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              required
              placeholder="Confirm New Password"
              value={passwords.confirmPassword}
              onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={changingPass}
            className="px-5 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
          >
            {changingPass ? "Updating..." : "Update Password"}
          </button>
        </form>

        <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-3">
          <h2 className="font-serif text-xl font-semibold">Notification Preferences</h2>
          <label className="flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={prefs.orderUpdates}
              onChange={(e) => setPrefs({ ...prefs, orderUpdates: e.target.checked })}
              className="accent-[#164C3A]"
            />
            Order & shipment status updates
          </label>
          <label className="flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={prefs.emailAlerts}
              onChange={(e) => setPrefs({ ...prefs, emailAlerts: e.target.checked })}
              className="accent-[#164C3A]"
            />
            Email alerts for confirmations & returns
          </label>
          <label className="flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={prefs.promotions}
              onChange={(e) => setPrefs({ ...prefs, promotions: e.target.checked })}
              className="accent-[#164C3A]"
            />
            Seasonal artisan collections & coupons
          </label>
          <button
            type="button"
            onClick={handleSavePrefs}
            className="mt-2 px-5 py-2.5 rounded-xl border border-[#164C3A] text-[#164C3A] text-sm font-semibold"
          >
            Save Preferences
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleLogout}
            className="px-5 py-2.5 rounded-xl border border-[#E8E5DC] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#F8F6F0]"
          >
            <LogOut size={16} /> Sign Out
          </button>

          <button
            type="button"
            onClick={handleDeletionRequest}
            className="px-5 py-2.5 rounded-xl bg-[#FFF5F2] border border-[#B85C38]/30 text-[#B85C38] text-sm font-semibold inline-flex items-center gap-2"
          >
            <Trash2 size={16} /> Request Account Deletion
          </button>
        </div>
      </div>
    </UserLayout>
  );
}

export default Settings;
