import { useEffect, useState } from "react";
import { MapPin, Plus, Trash2, CheckCircle2 } from "lucide-react";

import UserLayout from "../../layouts/UserLayout";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import { EmptyState } from "../../components/common/StateViews";
import { orderService } from "../../services/orderService";
import { getApiErrorMessage } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { INDIAN_STATES } from "../../utils/formatters";

function Addresses() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    fullName: user?.fullName || "",
    phone: user?.phone || "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
    label: "Home",
    isDefault: false,
  });

  const loadAddresses = async () => {
    setLoading(true);
    try {
      const list = await orderService.getAddresses();
      setAddresses(list || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAddresses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await orderService.createAddress(form);
      showToast("Address saved!");
      setModalOpen(false);
      setForm({
        fullName: user?.fullName || "",
        phone: user?.phone || "",
        line1: "",
        line2: "",
        city: "",
        state: "",
        pincode: "",
        label: "Home",
        isDefault: false,
      });
      await loadAddresses();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await orderService.setDefaultAddress(id);
      showToast("Default address updated.");
      await loadAddresses();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleDelete = async (id) => {
    try {
      await orderService.deleteAddress(id);
      showToast("Address deleted.", "info");
      await loadAddresses();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  return (
    <UserLayout
      title="Saved Addresses"
      subtitle="Manage Indian delivery addresses and default shipping preferences."
      breadcrumbs={[{ label: "Addresses" }]}
    >
      <div className="space-y-5">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Plus size={16} /> Add New Address
          </button>
        </div>

        {loading ? (
          <Loader label="Loading addresses..." />
        ) : addresses.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="No saved addresses yet"
            description="Add a delivery address for faster checkout across India."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div
                key={addr._id}
                className="bg-white rounded-2xl border border-[#E8E5DC] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F8F6F0] text-[#242A25]">
                      {addr.label}
                    </span>
                    {addr.isDefault && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#164C3A]">
                        <CheckCircle2 size={14} /> Default
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-base pt-1">{addr.fullName}</h3>
                  <p className="text-sm text-[#73796F]">
                    {addr.line1}
                    {addr.line2 ? `, ${addr.line2}` : ""}
                    <br />
                    {addr.city}, {addr.state} - {addr.pincode}
                    <br />
                    Phone: {addr.phone}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#F0EDE4]">
                  {!addr.isDefault ? (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(addr._id)}
                      className="text-xs font-semibold text-[#164C3A] hover:underline"
                    >
                      Set as Default
                    </button>
                  ) : (
                    <span className="text-xs text-[#73796F]">Primary delivery address</span>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDelete(addr._id)}
                    aria-label="Delete address"
                    className="text-xs text-[#B85C38] inline-flex items-center gap-1 hover:underline"
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Delivery Address">
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Full Name *"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
            <input
              required
              maxLength={10}
              placeholder="10-digit Phone *"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
          <input
            required
            placeholder="Address Line 1 *"
            value={form.line1}
            onChange={(e) => setForm({ ...form, line1: e.target.value })}
            className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
          />
          <input
            placeholder="Address Line 2 (Optional)"
            value={form.line2}
            onChange={(e) => setForm({ ...form, line2: e.target.value })}
            className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="City *"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
            <select
              required
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            >
              <option value="">State *</option>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input
              required
              maxLength={6}
              placeholder="PIN Code *"
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex items-center justify-between pt-1">
            <select
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm"
            >
              <option value="Home">Home</option>
              <option value="Work">Work</option>
              <option value="Other">Other</option>
            </select>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                className="accent-[#164C3A]"
              />
              Set as default
            </label>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
          >
            Save Address
          </button>
        </form>
      </Modal>
    </UserLayout>
  );
}

export default Addresses;
