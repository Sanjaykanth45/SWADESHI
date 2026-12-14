import { useEffect, useState } from "react";
import {
  Upload,
  Star,
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  CalendarDays,
  MessageSquare,
  Sparkles,
} from "lucide-react";

import UserLayout from "../../layouts/UserLayout";
import Loader from "../../components/common/Loader";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { userService } from "../../services/userService";
import { productService } from "../../services/productService";
import { getApiErrorMessage } from "../../services/api";
import { formatDate, resolveMediaUrl } from "../../utils/formatters";

function Profile() {
  const { updateUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let isMounted = true;

    Promise.all([userService.getProfile(), productService.getMyReviews()])
      .then(([prof, revs]) => {
        if (!isMounted) return;

        setProfile(prof);
        setFullName(prof?.fullName || "");
        setPhone(prof?.phone || "");
        setReviews(Array.isArray(revs) ? revs : []);
      })
      .catch((err) => {
        if (!isMounted) return;
        setLoadError(
          getApiErrorMessage(err, "Unable to load your profile. Please try again.")
        );
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();

    if (!/^\d{10}$/.test(phone)) {
      showToast("Please enter a valid 10-digit phone number.", "error");
      return;
    }

    setSaving(true);

    try {
      const updated = await userService.updateProfile({ fullName, phone });
      setProfile(updated);
      updateUser(updated);
      showToast("Personal details updated!");
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please select a valid image.", "error");
      e.target.value = "";
      return;
    }

    setUploading(true);

    try {
      const updated = await userService.uploadAvatar(file);
      setProfile(updated);
      updateUser(updated);
      showToast("Profile picture updated!");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to upload avatar."), "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const avatarUrl = profile?.avatar?.url
    ? resolveMediaUrl(profile.avatar.url)
    : null;

  return (
    <UserLayout
      title="My Profile"
      subtitle="Manage your personal details, profile picture and product reviews."
      breadcrumbs={[{ label: "Profile" }]}
    >
      {loading ? (
        <div className="flex min-h-[360px] items-center justify-center rounded-2xl border border-[#E8E5DC] bg-white">
          <Loader label="Loading your profile..." />
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
          <p className="font-semibold text-red-700">{loadError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-xl bg-[#164C3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#103A2C]"
          >
            Try Again
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Profile overview */}
          <section className="relative overflow-hidden rounded-2xl border border-[#E8E5DC] bg-white shadow-[0_8px_30px_rgba(30,50,35,0.04)]">
            <div className="h-28 bg-gradient-to-r from-[#164C3A] via-[#24634C] to-[#B85C38]" />

            <div className="px-5 pb-6 sm:px-8">
              <div className="-mt-12 flex flex-col items-center gap-4 sm:flex-row sm:items-end">
                <div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#F3F0E7] shadow-lg">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={profile?.fullName || "Profile"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserRound size={48} className="text-[#164C3A]" />
                  )}
                </div>

                <div className="min-w-0 flex-1 text-center sm:pb-1 sm:text-left">
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <h2 className="font-serif text-2xl font-bold text-[#242A25] sm:text-3xl">
                      {profile?.fullName || "Your Name"}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F0EB] px-2.5 py-1 text-xs font-semibold text-[#164C3A]">
                      <ShieldCheck size={13} />
                      Member
                    </span>
                  </div>

                  <p className="mt-1 flex items-center justify-center gap-2 text-sm text-[#73796F] sm:justify-start">
                    <Mail size={15} />
                    {profile?.email || "Email not available"}
                  </p>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#164C3A]/20 bg-[#F8F6F0] px-4 py-2.5 text-sm font-semibold text-[#164C3A] transition hover:border-[#164C3A] hover:bg-[#E8F0EB]">
                  <Upload size={16} />
                  {uploading ? "Uploading..." : "Change Photo"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarUpload}
                    disabled={uploading}
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Account information */}
          <section className="rounded-2xl border border-[#E8E5DC] bg-white p-5 shadow-[0_8px_30px_rgba(30,50,35,0.04)] sm:p-8">
            <div className="mb-6 flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F0EB] text-[#164C3A]">
                <UserRound size={21} />
              </div>
              <div>
                <h3 className="font-serif text-xl font-bold text-[#242A25] sm:text-2xl">
                  Personal Information
                </h3>
                <p className="mt-1 text-sm text-[#73796F]">
                  Keep your account information up to date.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-full-name"
                    className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#73796F]"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <UserRound
                      size={17}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9188]"
                    />
                    <input
                      id="profile-full-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full rounded-xl border border-[#E8E5DC] bg-[#FDFCFA] py-3 pl-11 pr-4 text-sm text-[#242A25] outline-none transition placeholder:text-[#A2A69E] focus:border-[#164C3A] focus:ring-4 focus:ring-[#164C3A]/10"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-phone"
                    className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#73796F]"
                  >
                    10-Digit Phone Number
                  </label>
                  <div className="relative">
                    <Phone
                      size={17}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9188]"
                    />
                    <input
                      id="profile-phone"
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      pattern="[0-9]{10}"
                      value={phone}
                      onChange={(e) =>
                        setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                      }
                      placeholder="Enter 10-digit number"
                      className="w-full rounded-xl border border-[#E8E5DC] bg-[#FDFCFA] py-3 pl-11 pr-4 text-sm text-[#242A25] outline-none transition placeholder:text-[#A2A69E] focus:border-[#164C3A] focus:ring-4 focus:ring-[#164C3A]/10"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#73796F]">
                    Email Address
                  </label>
                  <div className="flex items-center gap-3 rounded-xl border border-[#E8E5DC] bg-[#F3F2ED] px-4 py-3 text-sm text-[#73796F]">
                    <Mail size={17} />
                    <span className="min-w-0 break-all">
                      {profile?.email || "Email not available"}
                    </span>
                    <ShieldCheck size={17} className="ml-auto shrink-0 text-[#164C3A]" />
                  </div>
                  <p className="mt-2 text-xs text-[#8A9188]">
                    Your registered email address is displayed here.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-[#E8E5DC] pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#73796F]">
                  Make sure your contact details are correct.
                </p>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#164C3A] px-6 py-3 text-sm font-bold text-white shadow-md shadow-[#164C3A]/15 transition hover:-translate-y-0.5 hover:bg-[#103A2C] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  {saving ? "Saving Changes..." : "Save Changes"}
                </button>
              </div>
            </form>
          </section>

          {/* Reviews */}
          <section className="rounded-2xl border border-[#E8E5DC] bg-white p-5 shadow-[0_8px_30px_rgba(30,50,35,0.04)] sm:p-8">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FBF1DF] text-[#B85C38]">
                  <MessageSquare size={21} />
                </div>
                <div>
                  <h3 className="font-serif text-xl font-bold text-[#242A25] sm:text-2xl">
                    My Published Reviews
                  </h3>
                  <p className="mt-1 text-sm text-[#73796F]">
                    Your feedback on Indian handicrafts.
                  </p>
                </div>
              </div>

              <span className="w-fit rounded-full bg-[#F8F6F0] px-3 py-1.5 text-xs font-bold text-[#164C3A]">
                {reviews.length} {reviews.length === 1 ? "Review" : "Reviews"}
              </span>
            </div>

            {reviews.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DCD8CC] bg-[#FDFCFA] px-5 py-10 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FBF1DF] text-[#B85C38]">
                  <Sparkles size={25} />
                </div>
                <h4 className="mt-4 font-serif text-lg font-bold text-[#242A25]">
                  Your story starts with a review
                </h4>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#73796F]">
                  You haven&apos;t reviewed any handicrafts yet. Share your
                  experience after purchasing something you love.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <article
                    key={rev._id}
                    className="rounded-xl border border-[#E8E5DC] bg-[#FDFCFA] p-4 transition hover:border-[#C9D8CC] sm:p-5"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <h4 className="font-semibold text-[#242A25]">
                        {rev.product?.title || "Handcrafted Product"}
                      </h4>
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#73796F]">
                        <CalendarDays size={14} />
                        {formatDate(rev.createdAt)}
                      </span>
                    </div>

                    <div
                      className="mt-3 flex items-center gap-0.5 text-[#D9A441]"
                      aria-label={`${rev.rating} out of 5 stars`}
                    >
                      {Array.from({ length: Number(rev.rating) || 0 }).map(
                        (_, idx) => (
                          <Star key={idx} size={15} fill="currentColor" />
                        )
                      )}
                    </div>

                    <p className="mt-3 text-sm leading-7 text-[#626B62]">
                      {rev.comment}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </UserLayout>
  );
}

export default Profile;