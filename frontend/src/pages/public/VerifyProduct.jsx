import { Link } from "react-router-dom";
import { ShieldCheck, FileCheck2, Lock, CheckCircle2, ArrowRight } from "lucide-react";
import MainLayout from "../../layouts/MainLayout";
import PageHeader from "../../components/common/PageHeader";

function VerifyProduct() {
  const steps = [
    {
      icon: FileCheck2,
      title: "1. Private Document Submission",
      desc: "During onboarding, artisans upload government identity, workshop proof, or craft-cluster/GI certificates.",
    },
    {
      icon: Lock,
      title: "2. Protected Document Storage",
      desc: "Uploaded verification files are stored privately and never exposed through public product image URLs.",
    },
    {
      icon: ShieldCheck,
      title: "3. Administrative Review & History",
      desc: "Authorized Swadeshi admins inspect submissions, request additional proof if needed, and record auditable verification decisions.",
    },
    {
      icon: CheckCircle2,
      title: "4. Verified Artisan Badge & Listing Moderation",
      desc: "Approved studios receive the Verified Artisan badge, and newly submitted products undergo moderation before public listing.",
    },
  ];

  return (
    <MainLayout>
      <PageHeader
        eyebrow="TRUST & PROVENANCE"
        title="How Swadeshi Verification Works"
        subtitle="Our verification status is backed by human administrative document review—never synthetic claims."
        breadcrumbs={[{ label: "Verification Standards" }]}
      />

      <main className="max-w-5xl mx-auto px-5 sm:px-8 py-12 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-[#E8F0EB] text-[#164C3A] flex items-center justify-center">
                  <Icon size={22} />
                </div>
                <h2 className="font-serif text-xl font-semibold text-[#242A25]">{s.title}</h2>
                <p className="text-sm text-[#73796F] leading-relaxed">{s.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="bg-[#164C3A] text-white rounded-3xl p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="font-serif text-2xl font-semibold">Are you an Indian artisan or craft studio?</h3>
            <p className="text-sm text-white/80 mt-1">
              Register your workshop and submit your verification documents through your Artisan Portal.
            </p>
          </div>
          <Link
            to="/artisan/register"
            className="px-5 py-3 rounded-xl bg-[#D9A441] text-[#164C3A] text-sm font-semibold inline-flex items-center gap-2 shrink-0"
          >
            Start Onboarding <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    </MainLayout>
  );
}

export default VerifyProduct;
