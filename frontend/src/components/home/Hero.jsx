import { motion } from "framer-motion";
import { ArrowRight, MapPin } from "lucide-react";
import { Link } from "react-router-dom";

import heroImage from "../../images/Hero image.jpg";
import "./Hero.css";

const Hero = ({ stats }) => {
  const artisansCount = stats?.verifiedArtisansCount ?? 0;
  const productsCount = stats?.approvedProductsCount ?? 0;
  const statesCount = stats?.statesCount ?? 0;

  return (
    <section className="swadeshi-hero">
      <div className="hero-background">
        <img
          src={heroImage}
          alt="Traditional Indian pottery, textiles and handicrafts"
        />
      </div>

      <div className="hero-overlay"></div>

      <div className="hero-content">
        <motion.div
          className="hero-copy"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9 }}
        >
          <h1>
            Discover the
            <br />
            <span className="hero-italic">Pride</span> of India
          </h1>

          <p className="hero-intro">
            Celebrate Indian craftsmanship. Support verified local
            artisans. Bring home authentic products that carry the
            soul of India.
          </p>

          <div className="hero-buttons">
            <Link to="/discover" className="hero-shop-button">
              Explore products
              <ArrowRight size={18} />
            </Link>

            <Link to="/artisans" className="hero-maker-button">
              Meet our artisans
            </Link>
          </div>

          <div className="hero-stats">
            <div>
              <strong>{productsCount > 0 ? productsCount : "100%"}</strong>
              <span>{productsCount > 0 ? "Curated crafts" : "Indian heritage"}</span>
            </div>

            <div>
              <strong>{artisansCount}</strong>
              <span>Verified artisans</span>
            </div>

            <div>
              <strong>{statesCount}</strong>
              <span>States represented</span>
            </div>
          </div>
        </motion.div>
      </div>

      <motion.div
        className="hero-floating-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8, duration: 0.7 }}
      >
        <MapPin size={19} />
        <div>
          <strong>Made with tradition.</strong>
          <span>Every piece has a story.</span>
        </div>
      </motion.div>
    </section>
  );
};

export default Hero;
