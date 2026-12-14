import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, ArrowUpRight, Sparkles, X, BadgeCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { resolveMediaUrl } from "../../utils/formatters";
import "./MeetArtisans.css";

function MeetArtisans({ artisans = [], loading = false }) {
  const [activeState, setActiveState] = useState("All Artisans");
  const [selectedArtisan, setSelectedArtisan] = useState(null);

  const filters = useMemo(() => {
    const states = [...new Set(artisans.map((a) => a.state).filter(Boolean))].slice(0, 4);
    return ["All Artisans", ...states];
  }, [artisans]);

  const filteredArtisans =
    activeState === "All Artisans"
      ? artisans
      : artisans.filter((artisan) => artisan.state === activeState);

  return (
    <section className="artisan-section" id="artisans">
      <div className="artisan-bg-orb artisan-orb-1"></div>
      <div className="artisan-bg-orb artisan-orb-2"></div>

      <div className="artisan-container">
        <motion.div
          className="artisan-heading"
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <div className="artisan-eyebrow">THE PEOPLE BEHIND THE CRAFT</div>
          <h2>
            Meet the Hands
            <br />
            <span>Behind the Heritage.</span>
          </h2>
          <p>
            Every handmade creation has a story. Meet the verified Indian
            artisans who turn tradition, passion and skill into living art.
          </p>
        </motion.div>

        <div className="artisan-filters">
          {filters.map((filter) => (
            <button
              type="button"
              key={filter}
              className={`artisan-filter ${activeState === filter ? "active" : ""}`}
              onClick={() => setActiveState(filter)}
              aria-pressed={activeState === filter}
            >
              {filter}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="artisan-grid">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-96 rounded-2xl bg-[#EAE6DC] animate-pulse" />
            ))}
          </div>
        ) : filteredArtisans.length === 0 ? (
          <p className="text-center text-sm text-[#73796F] py-8">
            Verified artisan profiles will appear here once published.
          </p>
        ) : (
          <motion.div layout className="artisan-grid">
            <AnimatePresence mode="popLayout">
              {filteredArtisans.slice(0, 3).map((artisan, index) => (
                <motion.article
                  layout
                  key={artisan._id || artisan.slug}
                  className="artisan-card"
                  initial={{ opacity: 0, y: 40, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.5, delay: index * 0.1, ease: "easeOut" }}
                >
                  <div className="artisan-image-wrap">
                    <img
                      src={resolveMediaUrl(artisan.profileImage?.url || artisan.coverImage?.url)}
                      alt={artisan.businessName}
                      className="artisan-image"
                      loading="lazy"
                    />
                    <span className="artisan-image-tag inline-flex items-center gap-1">
                      <BadgeCheck size={12} />
                      {artisan.verificationStatus === "approved"
                        ? "VERIFIED MAKER"
                        : "ARTISAN STUDIO"}
                    </span>

                    <div className="artisan-image-overlay">
                      <span>{artisan.experienceYears || 5}+ YEARS OF CRAFT</span>
                    </div>
                  </div>

                  <div className="artisan-info">
                    <div className="artisan-location">
                      <MapPin size={14} />
                      {artisan.district ? `${artisan.district}, ` : ""}
                      {artisan.state}
                    </div>

                    <h3>{artisan.businessName}</h3>
                    <span className="artisan-craft">{artisan.craftSpecialization}</span>

                    <div className="artisan-quote-wrap">
                      <p className="artisan-quote">
                        &ldquo;{artisan.tagline || artisan.bio || "Crafted with heritage and care."}&rdquo;
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        className="artisan-story-btn"
                        onClick={() => setSelectedArtisan(artisan)}
                      >
                        Read story
                        <ArrowUpRight size={17} />
                      </button>

                      <Link
                        to={`/artisan-profile/${artisan.slug || artisan._id}`}
                        className="text-xs font-semibold text-[#B85C38] hover:underline"
                      >
                        Visit Studio →
                      </Link>
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        <motion.div
          className="artisan-banner"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <div className="banner-glow"></div>
          <div className="artisan-banner-content">
            <span>BE PART OF THEIR JOURNEY</span>
            <h3>
              Behind every product,
              <br />
              there is a maker with a legacy.
            </h3>
            <p>
              Support verified Indian artisans and explore their complete studio collections.
            </p>
          </div>
          <div className="artisan-banner-decoration">
            <Link
              to="/artisans"
              className="px-5 py-3 rounded-xl bg-[#D9A441] text-[#164C3A] font-semibold text-sm hover:bg-[#e5b557] transition-colors"
            >
              View All Artisans
            </Link>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {selectedArtisan && (
          <motion.div
            className="artisan-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedArtisan(null)}
          >
            <motion.div
              className="artisan-modal"
              role="dialog"
              aria-modal="true"
              aria-label={`${selectedArtisan.businessName} story`}
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="artisan-modal-close"
                onClick={() => setSelectedArtisan(null)}
                aria-label="Close story"
              >
                <X size={20} />
              </button>
              <div className="artisan-modal-image">
                <img
                  src={resolveMediaUrl(
                    selectedArtisan.profileImage?.url || selectedArtisan.coverImage?.url
                  )}
                  alt={selectedArtisan.businessName}
                />
                <div className="modal-image-overlay"></div>
              </div>
              <div className="artisan-modal-content">
                <span className="artisan-modal-label">THE MAKER&apos;S STORY</span>
                <h3>{selectedArtisan.businessName}</h3>
                <p className="artisan-modal-craft">
                  {selectedArtisan.craftSpecialization} · {selectedArtisan.state}
                </p>
                <p className="modal-story-text">
                  {selectedArtisan.story || selectedArtisan.bio}
                </p>
                <div className="flex items-center justify-between flex-wrap gap-3 mt-4">
                  <div className="artisan-modal-experience">
                    <Sparkles size={16} />
                    {selectedArtisan.experienceYears || 5}+ years of craftsmanship
                  </div>
                  <Link
                    to={`/artisan-profile/${selectedArtisan.slug || selectedArtisan._id}`}
                    className="px-4 py-2 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
                  >
                    Shop Maker&apos;s Crafts
                  </Link>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default MeetArtisans;
