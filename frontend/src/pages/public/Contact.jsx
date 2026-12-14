import { useState } from "react";
import { Mail, MapPin, Phone, Send, CheckCircle2 } from "lucide-react";
import MainLayout from "../../layouts/MainLayout";
import PageHeader from "../../components/common/PageHeader";
import { aiService } from "../../services/aiService";
import { getApiErrorMessage } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";

function Contact() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: user?.fullName || "",
    email: user?.email || "",
    phone: user?.phone || "",
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await aiService.submitEnquiry(form);
      setSubmitted(true);
      showToast("Your message has been received by Swadeshi Support!");
      setForm((prev) => ({ ...prev, subject: "", message: "" }));
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to submit enquiry."), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <PageHeader
        eyebrow="CUSTOMER & ARTISAN CARE"
        title="Help & Contact"
        subtitle="Questions about an order, artisan onboarding, or custom handicraft requests? Send us a message."
        breadcrumbs={[{ label: "Help & Contact" }]}
      />

      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-[#242A25]">Get in Touch</h2>
            <p className="text-sm text-[#73796F]">
              Our marketplace support team assists customers and artisans Monday–Saturday, 9:30 AM – 6:30 PM IST.
            </p>
            <div className="space-y-3 text-sm pt-2">
              <div className="flex items-center gap-3">
                <Mail size={17} className="text-[#164C3A]" />
                <span>care@swadeshi.marketplace</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone size={17} className="text-[#164C3A]" />
                <span>+91 80000 12345 (Customer & Artisan Desk)</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin size={17} className="text-[#164C3A]" />
                <span>Bengaluru & Jaipur Craft Operations</span>
              </div>
            </div>
          </div>

          <div className="bg-[#E8F0EB]/70 rounded-2xl border border-[#164C3A]/15 p-6 space-y-2 text-sm">
            <h3 className="font-serif text-lg font-semibold text-[#164C3A]">Shipping & Returns Policy</h3>
            <p className="text-[#242A25]/80">
              • Orders can be cancelled while Pending or Confirmed.<br />
              • Delivered items eligible for return requests from your Order Details page.<br />
              • Artisans dispatch verified handmade pieces with tracking updates.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E8E5DC] p-6 sm:p-8">
          {submitted ? (
            <div className="text-center py-10 space-y-3">
              <CheckCircle2 size={40} className="text-[#164C3A] mx-auto" />
              <h3 className="font-serif text-2xl font-semibold">Enquiry Submitted</h3>
              <p className="text-sm text-[#73796F]">
                Thank you for reaching out. Our team has logged your request.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-5 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-[#242A25]">Send a Message</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#73796F] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#73796F] mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#73796F] mb-1">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Order inquiry, artisan verification, or custom request"
                  className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#73796F] mb-1">
                  Message *
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#103A2C]"
              >
                <Send size={16} /> {submitting ? "Sending..." : "Submit Enquiry"}
              </button>
            </form>
          )}
        </div>
      </main>
    </MainLayout>
  );
}

export default Contact;
