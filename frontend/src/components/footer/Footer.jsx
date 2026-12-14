// Complete editorial Swadeshi Footer with live Newsletter subscription.

import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Leaf, Mail, MapPin, ShieldCheck } from "lucide-react";
import { aiService } from "../../services/aiService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";

function Footer() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await aiService.subscribeNewsletter(email.trim(), "", "footer");
      showToast("Subscribed to Swadeshi craft stories and new arrivals!");
      setEmail("");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to subscribe right now."), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#164C3A] text-[#F8F6F0] border-t border-[#103A2C]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/15">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#D9A441] text-[#164C3A] font-serif font-bold text-xl flex items-center justify-center">
                S
              </span>
              <div>
                <span className="font-serif text-2xl font-bold tracking-tight text-white">
                  SWADESHI<span className="text-[#D9A441]">.</span>
                </span>
                <p className="text-[11px] tracking-[0.22em] text-[#D9A441] font-semibold">
                  PROUDLY INDIAN
                </p>
              </div>
            </Link>
            <p className="text-sm text-white/80 leading-relaxed max-w-sm">
              Connecting traditional Indian artisans directly with modern homes. Every handcrafted piece supports living craft clusters across India.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-white/75">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-[#D9A441]" />
                Verified Artisan Network
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Leaf size={15} className="text-[#D9A441]" />
                Handcrafted in India
              </span>
            </div>
          </div>

          {/* Marketplace Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-serif text-base font-semibold text-white">Marketplace</h4>
            <ul className="space-y-2 text-sm text-white/75">
              <li><Link to="/discover" className="hover:text-[#D9A441] transition-colors">Shop All Crafts</Link></li>
              <li><Link to="/explore-india" className="hover:text-[#D9A441] transition-colors">Explore by State</Link></li>
              <li><Link to="/artisans" className="hover:text-[#D9A441] transition-colors">Meet the Artisans</Link></li>
              <li><Link to="/about" className="hover:text-[#D9A441] transition-colors">Artisan Stories</Link></li>
              <li><Link to="/swadeshi-ai" className="hover:text-[#D9A441] transition-colors">Craft Assistant</Link></li>
            </ul>
          </div>

          {/* Seller & Support Links */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-serif text-base font-semibold text-white">Artisans & Care</h4>
            <ul className="space-y-2 text-sm text-white/75">
              <li><Link to="/artisan" className="hover:text-[#D9A441] transition-colors">Sell on Swadeshi</Link></li>
              <li><Link to="/artisan/register" className="hover:text-[#D9A441] transition-colors">Artisan Onboarding</Link></li>
              <li><Link to="/verify-product" className="hover:text-[#D9A441] transition-colors">Artisan Verification</Link></li>
              <li><Link to="/about" className="hover:text-[#D9A441] transition-colors">Our Story</Link></li>
              <li><Link to="/contact" className="hover:text-[#D9A441] transition-colors">Help & Contact</Link></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-serif text-base font-semibold text-white">Craft Dispatch</h4>
            <p className="text-sm text-white/75">
              Receive stories from regional craft clusters, seasonal collections, and artisan spotlights.
            </p>
            <form onSubmit={handleSubscribe} className="flex items-center gap-2 pt-1">
              <div className="relative flex-1">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  aria-label="Newsletter email address"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-white/10 border border-white/20 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#D9A441]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                aria-label="Subscribe to newsletter"
                className="px-4 py-2.5 rounded-lg bg-[#D9A441] text-[#164C3A] font-semibold text-sm hover:bg-[#e7b556] transition-colors inline-flex items-center gap-1 disabled:opacity-60"
              >
                {submitting ? "..." : <ArrowRight size={17} />}
              </button>
            </form>
            <p className="text-xs text-white/60 flex items-center gap-1.5 pt-1">
              <MapPin size={13} className="text-[#D9A441]" />
              Pan-India Artisan Delivery & COD Support
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/65">
          <p>© {new Date().getFullYear()} SWADESHI Handicrafts Marketplace. Rooted in India.</p>
          <div className="flex items-center gap-5">
            <Link to="/about" className="hover:text-white transition-colors">Authenticity Policy</Link>
            <Link to="/contact" className="hover:text-white transition-colors">Returns & Care</Link>
            <Link to="/artisan/login" className="hover:text-white transition-colors">Seller Portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
