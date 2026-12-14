import { useEffect, useState } from "react";
import { ShieldCheck, Upload, Trash2, Save } from "lucide-react";

import ArtisanLayout from "../../layouts/ArtisanLayout";
import Loader from "../../components/common/Loader";
import { artisanService } from "../../services/artisanService";
import { verificationService } from "../../services/verificationService";
import { getApiErrorMessage } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { INDIAN_STATES, resolveMediaUrl } from "../../utils/formatters";

function ArtisanProfile() {
  const { setArtisan } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [verification, setVerification] = useState(null);
  const [docType, setDocType] = useState("artisan_id");
  const [docMask, setDocMask] = useState("");
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [profileImgFile, setProfileImgFile] = useState(null);
  const [coverImgFile, setCoverImgFile] = useState(null);
  const [previewUrls, setPreviewUrls] = useState({ profile: "", cover: "" });

  const [form, setForm] = useState({
    businessName: "",
    tagline: "",
    craftSpecialization: "",
    experienceYears: "5",
    state: "",
    district: "",
    address: "",
    pincode: "",
    bio: "",
    story: "",
    accountHolderName: "",
    bankName: "",
    ifscCode: "",
    upiId: "",
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [art, ver] = await Promise.all([
        artisanService.getMyProfile(),
        verificationService.getMyVerification(),
      ]);
      setArtisan(art);
      setVerification(ver);
      setForm({
        businessName: art.businessName || "",
        tagline: art.tagline || "",
        craftSpecialization: art.craftSpecialization || "",
        experienceYears: String(art.experienceYears ?? 5),
        state: art.state || "",
        district: art.district || "",
        address: art.address || "",
        pincode: art.pincode || "",
        bio: art.bio || "",
        story: art.story || "",
        accountHolderName: art.payoutDetails?.accountHolderName || "",
        bankName: art.payoutDetails?.bankName || "",
        ifscCode: art.payoutDetails?.ifscCode || "",
        upiId: art.payoutDetails?.upiId || "",
      });
      setPreviewUrls({
        profile: art.profileImage?.url || "",
        cover: art.coverImage?.url || "",
      });
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("businessName", form.businessName);
      fd.append("tagline", form.tagline);
      fd.append("craftSpecialization", form.craftSpecialization);
      fd.append("experienceYears", form.experienceYears);
      fd.append("state", form.state);
      fd.append("district", form.district);
      fd.append("address", form.address);
      fd.append("pincode", form.pincode);
      fd.append("bio", form.bio);
      fd.append("story", form.story);
      fd.append(
        "payoutDetails",
        JSON.stringify({
          accountHolderName: form.accountHolderName,
          bankName: form.bankName,
          ifscCode: form.ifscCode,
          upiId: form.upiId,
        })
      );
      if (profileImgFile) fd.append("profileImage", profileImgFile);
      if (coverImgFile) fd.append("coverImage", coverImgFile);

      const updated = await artisanService.updateMyProfile(fd);
      setArtisan(updated);
      showToast("Studio profile updated!");
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDocUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append("document", file);
      fd.append("documentType", docType);
      fd.append("documentNumberMasked", docMask);
      const updated = await verificationService.uploadDocument(fd);
      setVerification(updated);
      setDocMask("");
      showToast("Verification document uploaded privately!");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Upload failed."), "error");
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDoc = async (docId) => {
    try {
      const updated = await verificationService.deleteDocument(docId);
      setVerification(updated);
      showToast("Document removed.", "info");
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  if (loading) {
    return (
      <ArtisanLayout title="Studio Profile & Verification">
        <Loader />
      </ArtisanLayout>
    );
  }

  return (
    <ArtisanLayout
      title="Studio Profile & Verification"
      subtitle="Customize your public artisan storefront and manage private verification documents."
    >
      <div className="space-y-8">
        <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-5">
          <h2 className="font-serif text-xl font-semibold">Public Studio Details</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
                Profile Image
              </label>
              <div className="flex items-center gap-3">
                <img
                  src={resolveMediaUrl(previewUrls.profile)}
                  alt="Studio"
                  className="w-14 h-14 rounded-xl object-cover bg-[#F8F6F0]"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setProfileImgFile(e.target.files?.[0] || null)}
                  className="text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
                Cover Banner Image
              </label>
              <div className="flex items-center gap-3">
                <img
                  src={resolveMediaUrl(previewUrls.cover)}
                  alt="Cover"
                  className="w-20 h-14 rounded-xl object-cover bg-[#F8F6F0]"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setCoverImgFile(e.target.files?.[0] || null)}
                  className="text-xs"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              required
              placeholder="Business Name *"
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
            <input
              required
              placeholder="Craft Specialization *"
              value={form.craftSpecialization}
              onChange={(e) => setForm({ ...form, craftSpecialization: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>

          <input
            placeholder="Studio Tagline"
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <select
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm bg-white"
            >
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input
              placeholder="District"
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
            <input
              maxLength={6}
              placeholder="PIN Code"
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>

          <textarea
            rows={2}
            placeholder="Workshop Address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
          />

          <textarea
            rows={3}
            placeholder="Artisan Story & Craft Heritage"
            value={form.story}
            onChange={(e) => setForm({ ...form, story: e.target.value })}
            className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
          />

          <h3 className="font-serif text-lg font-semibold pt-2">Settlement Bank / UPI Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              placeholder="Account Holder Name"
              value={form.accountHolderName}
              onChange={(e) => setForm({ ...form, accountHolderName: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2 text-sm"
            />
            <input
              placeholder="Bank Name"
              value={form.bankName}
              onChange={(e) => setForm({ ...form, bankName: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2 text-sm"
            />
            <input
              placeholder="IFSC Code"
              value={form.ifscCode}
              onChange={(e) => setForm({ ...form, ifscCode: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2 text-sm"
            />
            <input
              placeholder="UPI ID"
              value={form.upiId}
              onChange={(e) => setForm({ ...form, upiId: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Save size={16} /> {saving ? "Saving..." : "Save Studio Profile"}
          </button>
        </form>

        {/* Private Verification Documents */}
        <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-serif text-xl font-semibold flex items-center gap-2">
              <ShieldCheck size={20} className="text-[#164C3A]" /> Verification Documents (Private)
            </h2>
            <span className="px-3 py-1 rounded-full bg-[#E8F0EB] text-[#164C3A] text-xs font-semibold capitalize">
              Status: {(verification?.status || "pending").replace(/_/g, " ")}
            </span>
          </div>

          {verification?.adminNotes && (
            <p className="text-sm text-[#B85C38] bg-[#FFF5F2] p-3 rounded-xl">
              Reviewer Notes: {verification.adminNotes}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="rounded-xl border border-[#E8E5DC] px-3 py-2.5 text-sm bg-white"
            >
              <option value="artisan_id">Artisan / Weaver ID Card</option>
              <option value="craft_certificate">Craft / GI Cluster Certificate</option>
              <option value="business_registration">Udyam / Business Registration</option>
              <option value="workshop_proof">Workshop Address Proof</option>
              <option value="pan_card">PAN Card</option>
            </select>
            <input
              placeholder="Masked ID # (e.g. XXXX-1234)"
              value={docMask}
              onChange={(e) => setDocMask(e.target.value)}
              className="rounded-xl border border-[#E8E5DC] px-3 py-2.5 text-sm"
            />
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold cursor-pointer">
              <Upload size={15} /> {uploadingDoc ? "Uploading..." : "Upload Document"}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                className="hidden"
                disabled={uploadingDoc}
                onChange={handleDocUpload}
              />
            </label>
          </div>

          {(verification?.documents || []).length > 0 && (
            <div className="space-y-2 pt-2">
              {verification.documents.map((doc) => (
                <div
                  key={doc._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#F8F6F0] text-sm"
                >
                  <div>
                    <strong className="capitalize">{doc.documentType.replace(/_/g, " ")}</strong>
                    <span className="text-xs text-[#73796F] block">
                      {doc.fileName} {doc.documentNumberMasked ? `· ${doc.documentNumberMasked}` : ""}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteDoc(doc._id)}
                    className="text-[#B85C38] p-1.5"
                    aria-label="Remove document"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ArtisanLayout>
  );
}

export default ArtisanProfile;
