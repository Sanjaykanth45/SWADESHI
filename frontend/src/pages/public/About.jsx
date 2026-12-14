import { Link } from "react-router-dom";
import { ShieldCheck, HandHeart, Leaf, MapPin, ArrowRight } from "lucide-react";
import MainLayout from "../../layouts/MainLayout";
import PageHeader from "../../components/common/PageHeader";

function About() {
  return (
    <MainLayout>
      <PageHeader
        eyebrow="OUR STORY & MISSION"
        title="Preserving Living Indian Craftsmanship"
        subtitle="Swadeshi connects master weavers, potters, woodcarvers, and folk painters directly with conscious buyers across India."
        breadcrumbs={[{ label: "Our Story" }]}
      />

      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-12 space-y-12">
        <div className="bg-white rounded-3xl border border-[#E8E5DC] p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-serif text-3xl font-semibold text-[#242A25]">
              Direct from Workshop to Home
            </h2>
            <p className="text-[#73796F] leading-relaxed">
              India&apos;s traditional craft clusters—from Kanchipuram&apos;s silk looms and Jaipur&apos;s blue pottery kilns to Kutch&apos;s embroidery villages and Bankura&apos;s Dokra foundries—carry centuries of inherited skill. Swadeshi removes opaque middlemen so artisans earn fair margins while customers receive authentic, provenance-documented creations.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/discover"
                className="px-5 py-3 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#103A2C]"
              >
                Explore Marketplace <ArrowRight size={16} />
              </Link>
              <Link
                to="/artisan"
                className="px-5 py-3 rounded-xl border border-[#164C3A] text-[#164C3A] text-sm font-semibold hover:bg-[#E8F0EB]"
              >
                Join as an Artisan
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <img
              src="https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?w=900"
              alt="Indian artisan shaping clay pottery"
              className="rounded-2xl w-full h-72 object-cover"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-2">
            <ShieldCheck size={24} className="text-[#164C3A]" />
            <h3 className="font-serif text-xl font-semibold">Admin-Verified Artisans</h3>
            <p className="text-sm text-[#73796F]">
              Every verified seller undergoes document and workshop verification reviewed by our curation team.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-2">
            <HandHeart size={24} className="text-[#B85C38]" />
            <h3 className="font-serif text-xl font-semibold">Transparent Settlements</h3>
            <p className="text-sm text-[#73796F]">
              Clear platform commission tracking and itemized earnings dashboards empower every independent studio.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-2">
            <Leaf size={24} className="text-[#164C3A]" />
            <h3 className="font-serif text-xl font-semibold">Sustainable Heritage</h3>
            <p className="text-sm text-[#73796F]">
              Natural fibres, mineral pigments, handloom weaves, and small-batch production rooted in local ecology.
            </p>
          </div>
        </div>

        <div className="bg-[#164C3A] text-white rounded-3xl p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-3">
            <MapPin size={22} className="text-[#D9A441] mt-1 shrink-0" />
            <div>
              <h3 className="font-serif text-2xl font-semibold">Pan-India Craft Discovery</h3>
              <p className="text-sm text-white/80">
                Browse handmade treasures state by state on our interactive India craft map.
              </p>
            </div>
          </div>
          <Link
            to="/explore-india"
            className="px-5 py-3 rounded-xl bg-[#D9A441] text-[#164C3A] font-semibold text-sm shrink-0"
          >
            Explore India
          </Link>
        </div>
      </main>
    </MainLayout>
  );
}

export default About;
