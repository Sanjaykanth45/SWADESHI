
import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  ShieldCheck,
  ShieldAlert,
  ShieldQuestion,
  Leaf,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  Info,
  Package,
  Globe2,
  Factory,
  Sparkles,
  RotateCcw,
  ShoppingBag,
  BadgeCheck,
} from "lucide-react";
import "./SwadeshiVerifier.css";

/*
  Sample verification records.
  These are demonstration entries, not a live verified product database.
*/

const productDatabase = [
  {
    id: 1,
    name: "Amul Butter",
    brand: "Amul",
    brandOrigin: "India",
    manufacturingCountry: "India",
    status: "indian",
    category: "Dairy",
    evidence: "Sample demonstration record",
    description:
      "Amul is an Indian dairy cooperative brand associated with Gujarat Cooperative Milk Marketing Federation.",
    alternatives: ["Indian dairy cooperatives", "Local dairy products"],
  },
  {
    id: 2,
    name: "Tata Tea",
    brand: "Tata Consumer Products",
    brandOrigin: "India",
    manufacturingCountry: "Needs product-level confirmation",
    status: "needs-verification",
    category: "Beverages",
    evidence: "Brand origin shown; specific product manufacturing needs confirmation",
    description:
      "Tata Consumer Products is an Indian company. The manufacturing origin of a particular pack should be checked on its label.",
    alternatives: ["Regional Indian tea brands", "Locally sourced loose-leaf tea"],
  },
  {
    id: 3,
    name: "Nike Shoes",
    brand: "Nike",
    brandOrigin: "United States",
    manufacturingCountry: "Varies by product",
    status: "non-indian",
    category: "Footwear",
    evidence: "Brand origin; manufacturing varies by product",
    description:
      "Nike is an American sportswear brand. Individual products may be manufactured in different countries.",
    alternatives: ["Indian footwear brands", "Domestic sportswear manufacturers"],
  },
  {
    id: 4,
    name: "Kanchipuram Silk Saree",
    brand: "Regional artisan / seller",
    brandOrigin: "India",
    manufacturingCountry: "Needs seller confirmation",
    status: "needs-verification",
    category: "Textiles",
    evidence: "Traditional craft reference; seller and product origin must be checked",
    description:
      "Kanchipuram is renowned for its silk weaving tradition. Verify the seller, product details and authenticity before purchase.",
    alternatives: ["Verified Kanchipuram weavers", "Indian handloom cooperatives"],
  },
  {
    id: 5,
    name: "Patanjali Honey",
    brand: "Patanjali",
    brandOrigin: "India",
    manufacturingCountry: "Needs product-level confirmation",
    status: "needs-verification",
    category: "Food",
    evidence: "Brand origin shown; check the specific package",
    description:
      "Patanjali is an Indian brand. Check the product packaging for the actual country of origin and manufacturer.",
    alternatives: ["Indian beekeepers", "Locally sourced honey producers"],
  },
];

const statusInformation = {
  indian: {
    label: "Indian Brand",
    subtitle: "Indian brand origin identified",
    icon: ShieldCheck,
    className: "verified-indian",
  },
  "non-indian": {
    label: "Non-Indian Brand",
    subtitle: "Brand origin identified outside India",
    icon: ShieldAlert,
    className: "verified-foreign",
  },
  "needs-verification": {
    label: "Needs Verification",
    subtitle: "More product-level evidence is required",
    icon: ShieldQuestion,
    className: "verification-pending",
  },
};

function SwadeshiVerifier() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [searchHistory, setSearchHistory] = useState([]);
  const [error, setError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const searchIdRef = useRef(0);

  const verifyProduct = (value) => {
    const query = value.trim();

    if (!query) {
      setError("Please enter a product or brand name.");
      setSelectedProduct(null);
      return;
    }

    setError("");
    setIsSearching(true);
    setSelectedProduct(null);

    const currentSearchId = ++searchIdRef.current;

    setTimeout(() => {
      if (currentSearchId !== searchIdRef.current) return;

      const result = productDatabase.find(
        (product) =>
          product.name.toLowerCase() === query.toLowerCase() ||
          product.brand.toLowerCase() === query.toLowerCase()
      );

      if (result) {
        setSelectedProduct(result);
        setSearchHistory((previous) => [
          query,
          ...previous.filter(
            (item) => item.toLowerCase() !== query.toLowerCase()
          ),
        ].slice(0, 5));
      } else {
        setSelectedProduct({
          id: ++searchIdRef.current,
          name: query,
          brand: "Not identified",
          brandOrigin: "Unknown",
          manufacturingCountry: "Unknown",
          status: "needs-verification",
          category: "Unclassified",
          evidence: "No matching record in the demonstration database",
          description:
            "We could not find a matching product in our current sample database. This does not mean the product is Indian or non-Indian. Check the package label, manufacturer details and country of origin.",
          alternatives: [
            "Search for Indian manufacturers",
            "Explore local artisan products",
            "Check verified Indian sellers",
          ],
        });

        setSearchHistory((previous) => [
          query,
          ...previous.filter(
            (item) => item.toLowerCase() !== query.toLowerCase()
          ),
        ].slice(0, 5));
      }

      setIsSearching(false);
    }, 650);
  };

  const resetVerifier = () => {
    searchIdRef.current += 1;
    setSearchTerm("");
    setSelectedProduct(null);
    setError("");
    setIsSearching(false);
  };

  const activeStatus = selectedProduct
    ? statusInformation[selectedProduct.status]
    : null;

  const StatusIcon = activeStatus?.icon;

  return (
    <section className="swadeshi-verifier-section" id="swadeshi-verifier">
      <div className="verifier-decoration verifier-decoration-one" />
      <div className="verifier-decoration verifier-decoration-two" />

      <div className="verifier-container">

        {/* HEADING */}

        <motion.div
          className="verifier-heading"
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <span className="verifier-eyebrow">
            <Sparkles size={14} />
            MAKE INFORMED CHOICES
          </span>

          <h2>
            Is it
            <br />
            <span>Swadeshi?</span>
          </h2>

          <p>
            Curious about where your favourite products come from?
            Check brand origin, manufacturing details and available
            evidence before making a choice.
          </p>
        </motion.div>

        {/* VERIFICATION SEARCH */}

        <motion.div
          className="verifier-main-card"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.1 }}
        >
          <div className="verifier-card-top">
            <div className="verifier-card-icon">
              <ShieldCheck size={25} />
            </div>

            <div>
              <span>SWADESHI PRODUCT CHECK</span>
              <h3>Know what you're buying.</h3>
            </div>

            <div className="verifier-top-decoration">
              <Leaf size={35} />
            </div>
          </div>

          <form
            className="verifier-search-form"
            onSubmit={(event) => {
              event.preventDefault();
              verifyProduct(searchTerm);
            }}
          >
            <div className="verifier-search-input">
              <Search size={19} />

              <input
                type="text"
                placeholder="Enter product name or brand..."
                value={searchTerm}
                onChange={(event) => {
                  setSearchTerm(event.target.value);
                  setError("");
                }}
                aria-label="Enter product name or brand"
              />

              {searchTerm && (
                <button
                  type="button"
                  className="verifier-input-clear"
                  onClick={() => {
                    setSearchTerm("");
                    setError("");
                  }}
                  aria-label="Clear search"
                >
                  <XCircle size={17} />
                </button>
              )}
            </div>

            <button
              className="verifier-search-button"
              type="submit"
              disabled={isSearching}
            >
              {isSearching ? "Checking..." : "Check Product"}
              <ArrowRight size={17} />
            </button>
          </form>

          {error && (
            <motion.p
              className="verifier-error"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Info size={14} />
              {error}
            </motion.p>
          )}

          <div className="verifier-search-hint">
            <span>TRY EXAMPLES</span>

            {["Amul Butter", "Tata Tea", "Nike Shoes"].map((name) => (
              <button
                type="button"
                key={name}
                onClick={() => {
                  setSearchTerm(name);
                  verifyProduct(name);
                }}
              >
                {name}
              </button>
            ))}
          </div>

          {/* RESULT */}

          <AnimatePresence mode="wait">
            {isSearching && (
              <motion.div
                className="verifier-loading"
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="verifier-loading-icon">
                  <Search size={24} />
                </div>
                <span>Checking product information...</span>
                <div className="verifier-loading-bar">
                  <span />
                </div>
              </motion.div>
            )}

            {selectedProduct && !isSearching && (
              <motion.div
                className="verifier-result"
                key={selectedProduct.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4 }}
              >
                <div className={`verifier-status-card ${activeStatus.className}`}>
                  <div className="verifier-status-icon">
                    <StatusIcon size={29} />
                  </div>

                  <div className="verifier-status-text">
                    <span>VERIFICATION RESULT</span>
                    <h3>{activeStatus.label}</h3>
                    <p>{activeStatus.subtitle}</p>
                  </div>

                  <BadgeCheck className="verifier-status-badge" size={30} />
                </div>

                <div className="verifier-product-overview">
                  <div className="verifier-product-symbol">
                    <Package size={34} />
                  </div>

                  <div>
                    <span>PRODUCT IDENTIFIED</span>
                    <h3>{selectedProduct.name}</h3>
                    <p>{selectedProduct.category}</p>
                  </div>
                </div>

                <div className="verifier-facts-grid">
                  <div className="verifier-fact">
                    <div className="verifier-fact-icon">
                      <Globe2 size={17} />
                    </div>
                    <span>BRAND ORIGIN</span>
                    <strong>{selectedProduct.brandOrigin}</strong>
                  </div>

                  <div className="verifier-fact">
                    <div className="verifier-fact-icon">
                      <Factory size={17} />
                    </div>
                    <span>MANUFACTURING</span>
                    <strong>{selectedProduct.manufacturingCountry}</strong>
                  </div>
                </div>

                <div className="verifier-evidence">
                  <div className="verifier-evidence-heading">
                    <Info size={16} />
                    <span>PRODUCT INFORMATION</span>
                  </div>

                  <p>{selectedProduct.description}</p>

                  <small>
                    Evidence: {selectedProduct.evidence}
                  </small>
                </div>

                <div className="verifier-alternatives">
                  <div className="verifier-alternative-heading">
                    <Leaf size={17} />
                    <span>EXPLORE INDIAN ALTERNATIVES</span>
                  </div>

                  <div className="verifier-alternative-list">
                    {selectedProduct.alternatives.map((item) => (
                      <div key={item}>
                        <CheckCircle2 size={15} />
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="verifier-result-actions">
                  <button
                    type="button"
                    onClick={resetVerifier}
                    className="verifier-check-again"
                  >
                    <RotateCcw size={15} />
                    Check Another Product
                  </button>

                  <span>
                    <ShoppingBag size={14} />
                    Choose consciously
                  </span>
                </div>

                <p className="verifier-result-disclaimer">
                  Demonstration result only. Confirm the exact product's
                  label, manufacturer, country of origin and supporting
                  documents before treating it as verified.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* SEARCH HISTORY */}

          {searchHistory.length > 0 && (
            <div className="verifier-history">
              <span>RECENT SEARCHES</span>

              <div>
                {searchHistory.map((item) => (
                  <button
                    type="button"
                    key={item}
                    onClick={() => {
                      setSearchTerm(item);
                      verifyProduct(item);
                    }}
                  >
                    {item}
                    <ArrowUpRight size={12} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.div>

        {/* HOW IT WORKS */}

        <div className="verifier-how-section">
          <motion.div
            className="verifier-how-heading"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <span>HOW IT WORKS</span>
            <h3>Three steps to smarter shopping.</h3>
          </motion.div>

          <div className="verifier-steps">
            {[
              {
                number: "01",
                icon: Search,
                title: "Search",
                text: "Enter a product name or brand you want to check.",
              },
              {
                number: "02",
                icon: ShieldCheck,
                title: "Verify",
                text: "Review its brand origin, manufacturing details and evidence.",
              },
              {
                number: "03",
                icon: Leaf,
                title: "Choose",
                text: "Explore Indian alternatives and support local makers.",
              },
            ].map((step, index) => {
              const Icon = step.icon;

              return (
                <motion.div
                  className="verifier-step"
                  key={step.number}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.12 }}
                >
                  <div className="verifier-step-top">
                    <span>{step.number}</span>
                    <Icon size={23} />
                  </div>

                  <h4>{step.title}</h4>
                  <p>{step.text}</p>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* CLOSING MESSAGE */}

        <motion.div
          className="verifier-closing"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
        >
          <span />
          <p>
            Every purchase is a choice.
            <strong> Make it meaningful.</strong>
          </p>
          <span />
        </motion.div>

      </div>
    </section>
  );
}

export default SwadeshiVerifier;
