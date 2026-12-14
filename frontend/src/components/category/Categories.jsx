import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { resolveMediaUrl } from "../../utils/formatters";
import "./Categories.css";

const Categories = ({ categories = [], loading = false }) => {
  const displayCategories = categories.slice(0, 4);

  return (
    <section className="categories-section" id="categories">
      <div className="categories-container">
        <motion.div
          className="categories-heading"
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div className="categories-eyebrow">
            <span className="eyebrow-dot"></span> CURATED WITH CARE
          </div>

          <div className="categories-title-row">
            <div className="title-text-group">
              <h2>Shop by category</h2>
              <p>Discover thoughtfully crafted products inspired by India&apos;s rich heritage.</p>
            </div>

            <Link to="/discover" className="categories-view-all">
              View all categories
              <ArrowUpRight size={18} strokeWidth={2.5} />
            </Link>
          </div>
        </motion.div>

        {loading ? (
          <div className="categories-grid">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-80 rounded-2xl bg-[#EAE6DC] animate-pulse"
              />
            ))}
          </div>
        ) : displayCategories.length === 0 ? (
          <p className="text-center text-sm text-[#73796F] py-8">
            Craft categories are being curated.
          </p>
        ) : (
          <div className="categories-grid">
            {displayCategories.map((category, index) => (
              <motion.div
                key={category._id || category.slug}
                className="category-card"
                initial={{ opacity: 0, y: 35 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.08 }}
              >
                <Link
                  to={`/discover?category=${encodeURIComponent(category.slug || category.name)}`}
                  className="category-card-link"
                >
                  <div className="category-image-wrapper">
                    <img
                      src={resolveMediaUrl(category.image?.url)}
                      alt={category.name}
                      className="category-bg-img"
                      loading="lazy"
                    />
                    <div className="category-image-overlay"></div>

                    <div className="category-top-bar">
                      <span className="category-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="category-arrow">
                        <ArrowUpRight size={20} strokeWidth={2} />
                      </span>
                    </div>

                    <div className="category-content">
                      <span className="category-subtitle">
                        {category.subtitle || "HANDCRAFTED COLLECTION"}
                      </span>
                      <h3>{category.name}</h3>
                      <p>{category.description}</p>

                      <div className="category-explore">
                        <span>EXPLORE COLLECTION</span>
                        <ArrowUpRight size={16} />
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}

        <div className="categories-bottom">
          Every creation carries a piece of India&apos;s heritage.
        </div>
      </div>
    </section>
  );
};

export default Categories;
