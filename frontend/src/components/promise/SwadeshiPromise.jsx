import { motion } from "framer-motion";
import {
  Heart,
  HandHeart,
  Leaf,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";
import "./SwadeshiPromise.css";

const promises = [
  {
    number: "01",
    icon: HandHeart,
    title: "Empowering Artisans",
    description:
      "Every purchase supports India's talented artisans, their families, and generations of traditional craftsmanship.",
    label: "PEOPLE FIRST",
  },
  {
    number: "02",
    icon: ShieldCheck,
    title: "Authentically Indian",
    description:
      "Discover products rooted in Indian culture, heritage, and authentic local craftsmanship.",
    label: "MADE IN INDIA",
  },
  {
    number: "03",
    icon: Leaf,
    title: "Conscious Choices",
    description:
      "Choose thoughtfully made products that celebrate natural materials and responsible craftsmanship.",
    label: "SUSTAINABLE LIVING",
  },
];

function SwadeshiPromise() {
  return (
    <section className="promise-section" id="our-promise">
      
      {/* Background Decorative Elements */}
      <div className="promise-bg-orb promise-orb-1"></div>
      <div className="promise-bg-orb promise-orb-2"></div>

      <div className="promise-container">
        <motion.div
          className="promise-heading"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <span className="promise-eyebrow">
            <Heart size={16} className="eyebrow-icon" />
            THE SWADESHI PROMISE
          </span>

          <h2>
            Every Purchase Has
            <br />
            <span>A Purpose.</span>
          </h2>

          <p>
            More than shopping, it's a movement to celebrate Indian
            craftsmanship, empower local communities, and preserve our heritage.
          </p>
        </motion.div>

        <div className="promise-grid">
          {promises.map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.div
                className="promise-card"
                key={item.number}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{
                  duration: 0.7,
                  delay: index * 0.15,
                  ease: "easeOut"
                }}
              >
                <div className="promise-card-top">
                  <span className="promise-number">{item.number}</span>
                  <div className="promise-icon-wrapper">
                    <span className="promise-icon">
                      <Icon size={24} strokeWidth={1.5} />
                    </span>
                  </div>
                </div>

                <div className="promise-card-content">
                  <span className="promise-label">{item.label}</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>

                <div className="promise-card-bottom">
                  <span>OUR COMMITMENT</span>
                  <ArrowUpRight size={20} className="card-arrow" />
                </div>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          className="promise-bottom-note"
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <span className="promise-note-line"></span>
          <p>When you choose Swadeshi, you choose to make a difference.</p>
          <span className="promise-note-line"></span>
        </motion.div>
      </div>
    </section>
  );
}

export default SwadeshiPromise;