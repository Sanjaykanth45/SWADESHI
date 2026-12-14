import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  ShoppingBag,
  MapPinned,
  Leaf,
  ArrowUpRight,
  Heart,
  Sparkles,
  HandHeart,
} from "lucide-react";
import "./SwadeshiImpact.css";

const statistics = [
  {
    value: 500,
    suffix: "+",
    label: "Artisans & Makers",
    description: "Celebrating the people behind every creation.",
    icon: Users,
  },
  {
    value: 1200,
    suffix: "+",
    label: "Indian Creations",
    description: "Discovering products made with passion.",
    icon: ShoppingBag,
  },
  {
    value: 25,
    suffix: "+",
    label: "States & Regions",
    description: "Exploring India's diverse craft traditions.",
    icon: MapPinned,
  },
];

const impactFeatures = [
  {
    id: 1,
    icon: HandHeart,
    number: "01",
    title: "Supporting Local Artisans",
    description:
      "Your choices help independent makers showcase their skills and grow their craft businesses.",
    detail:
      "We bring artisans and customers closer by giving traditional makers a space to share their work and stories.",
  },
  {
    id: 2,
    icon: Heart,
    number: "02",
    title: "Preserving Indian Heritage",
    description:
      "Discover traditional crafts, regional techniques and designs passed down through generations.",
    detail:
      "From handloom weaving to folk art, every craft carries a story worth discovering and preserving.",
  },
  {
    id: 3,
    icon: Leaf,
    number: "03",
    title: "Making Thoughtful Choices",
    description:
      "Explore handmade products and learn more about the materials and makers behind them.",
    detail:
      "We encourage mindful shopping by helping customers understand where products come from and who makes them.",
  },
  {
    id: 4,
    icon: Sparkles,
    number: "04",
    title: "Discovering India's Diversity",
    description:
      "Travel through India's creative traditions, one region and one handmade product at a time.",
    detail:
      "Explore the unique identity of different Indian regions through their crafts, makers and products.",
  },
];

function AnimatedCounter({ value, suffix }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let current = 0;
    const duration = 1600;
    const steps = 45;
    const increment = value / steps;
    const intervalTime = duration / steps;

    const timer = setInterval(() => {
      current += increment;

      if (current >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [value]);

  return (
    <span>
      {count.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

function SwadeshiImpact() {
  const [activeFeature, setActiveFeature] = useState(null);

  return (
    <section className="impact-section" id="why-swadeshi">
      <div className="impact-decoration impact-decoration-one" />
      <div className="impact-decoration impact-decoration-two" />

      <div className="impact-container">
        {/* Heading */}
        <motion.div
          className="impact-heading"
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <span className="impact-eyebrow">
           
            WHY CHOOSE SWADESHI
          </span>

          <h2>
            Your Choice.
            <br />
            <span>Our Collective Impact.</span>
          </h2>

          <p>
            Every Indian product has a story. Every local maker has a
            dream. Together, we can create a marketplace that celebrates
            both.
          </p>
        </motion.div>

        {/* Statistics */}
        <div className="impact-stats">
          {statistics.map((stat, index) => {
            const Icon = stat.icon;

            return (
              <motion.div
                className="impact-stat"
                key={stat.label}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.6,
                  delay: index * 0.15,
                }}
              >
                <div className="impact-stat-icon">
                  <Icon size={21} strokeWidth={1.6} />
                </div>

                <div className="impact-stat-number">
                  <AnimatedCounter
                    value={stat.value}
                    suffix={stat.suffix}
                  />
                </div>

                <h3>{stat.label}</h3>
                <p>{stat.description}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Divider */}
        <div className="impact-divider">
          <span />
          {/* <Sparkles size={17} /> */}
          <span />
        </div>

        {/* Impact cards */}
        <div className="impact-subheading">
          <span>MORE THAN A MARKETPLACE</span>
          <h3>A Movement That Matters.</h3>
        </div>

        <div className="impact-feature-grid">
          {impactFeatures.map((feature, index) => {
            const Icon = feature.icon;
            const isActive = activeFeature === feature.id;

            return (
              <motion.article
                className={`impact-feature-card ${
                  isActive ? "expanded" : ""
                }`}
                key={feature.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.55,
                  delay: index * 0.1,
                }}
              >
                <div className="impact-feature-top">
                  <span className="impact-feature-number">
                    {feature.number}
                  </span>

                  <div className="impact-feature-icon">
                    <Icon size={24} strokeWidth={1.6} />
                  </div>
                </div>

                <h4>{feature.title}</h4>
                <p>{feature.description}</p>

                <AnimatePresence initial={false}>
                  {isActive && (
                    <motion.div
                      className="impact-feature-detail"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      {feature.detail}
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  className="impact-feature-button"
                  onClick={() =>
                    setActiveFeature(isActive ? null : feature.id)
                  }
                  aria-expanded={isActive}
                >
                  {isActive ? "Show less" : "Explore more"}
                  <ArrowUpRight
                    size={17}
                    className={isActive ? "impact-arrow-active" : ""}
                  />
                </button>
              </motion.article>
            );
          })}
        </div>

        {/* Closing message */}
        <motion.div
          className="impact-closing"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div className="impact-closing-icon">
            <Heart size={21} />
          </div>

          <p>
            Choose local. Celebrate tradition.
            <span> Make every purchase meaningful.</span>
          </p>

          <div className="impact-closing-brand">
            MADE WITH <span>♥</span> IN INDIA
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default SwadeshiImpact;