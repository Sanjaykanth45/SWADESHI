
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Search,
  Sparkles,
  ArrowUpRight,
  ShoppingBag,
  Palette,
  X,
  Compass,
} from "lucide-react";
import { IndiaMap } from "vardhan-maps/react";
import "./SwadeshiMap.css";

const stateData = [
  {
    id: "tamil-nadu",
    name: "Tamil Nadu",
    capital: "Chennai",
    region: "South India",
    craft: "Kanchipuram Silk & Tanjore Art",
    products: ["Kanchipuram Silk", "Tanjore Paintings", "Bronze Sculptures"],
    description:
      "Tamil Nadu is celebrated for its beautiful silk weaving, traditional bronze sculptures and rich temple art heritage.",
    image:
      "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?w=700&auto=format&fit=crop",
    tag: "SOUTHERN HERITAGE",
  },
  {
    id: "rajasthan",
    name: "Rajasthan",
    capital: "Jaipur",
    region: "North India",
    craft: "Blue Pottery & Block Printing",
    products: ["Blue Pottery", "Bandhani Textiles", "Jaipuri Handicrafts"],
    description:
      "Rajasthan is known for its vibrant textiles, intricate block printing, blue pottery and traditional handmade decor.",
    image:
      "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?w=700&auto=format&fit=crop",
    tag: "ROYAL CRAFTS",
  },
  {
    id: "gujarat",
    name: "Gujarat",
    capital: "Gandhinagar",
    region: "West India",
    craft: "Bandhani & Embroidery",
    products: ["Bandhani", "Kutchi Embroidery", "Patola Sarees"],
    description:
      "Gujarat has a rich tradition of textile crafts, mirror work, embroidery and distinctive handwoven fabrics.",
    image:
      "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=700&auto=format&fit=crop",
    tag: "TEXTILE HERITAGE",
  },
  {
    id: "west-bengal",
    name: "West Bengal",
    capital: "Kolkata",
    region: "East India",
    craft: "Kantha Embroidery & Terracotta",
    products: ["Kantha Work", "Terracotta Art", "Dokra Craft"],
    description:
      "West Bengal is known for its delicate Kantha embroidery, terracotta artistry and traditional metal crafts.",
    image:
      "https://images.unsplash.com/photo-1605721911519-3dfeb3be25e7?w=700&auto=format&fit=crop",
    tag: "EASTERN ARTISTRY",
  },
  {
    id: "bihar",
    name: "Bihar",
    capital: "Patna",
    region: "East India",
    craft: "Madhubani Painting",
    products: ["Madhubani Paintings", "Sikki Grass Crafts", "Handmade Decor"],
    description:
      "Bihar's artistic heritage includes colourful Madhubani paintings and beautiful crafts made using natural materials.",
    image:
      "https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?w=700&auto=format&fit=crop",
    tag: "FOLK ART",
  },
  {
    id: "jammu-and-kashmir",
    name: "Jammu & Kashmir",
    capital: "Srinagar",
    region: "North India",
    craft: "Pashmina & Papier-Mâché",
    products: ["Pashmina Shawls", "Walnut Wood Carving", "Papier-Mâché"],
    description:
      "Jammu and Kashmir is renowned for its fine Pashmina weaving, detailed wood carving and colourful papier-mâché art.",
    image:
      "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?w=700&auto=format&fit=crop",
    tag: "HIMALAYAN CRAFTS",
  },
  {
    id: "kerala",
    name: "Kerala",
    capital: "Thiruvananthapuram",
    region: "South India",
    craft: "Coir & Mural Painting",
    products: ["Coir Products", "Kerala Mural Art", "Handloom Textiles"],
    description:
      "Kerala's traditional crafts include coir products, mural paintings, wood carving and distinctive handloom textiles.",
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=700&auto=format&fit=crop",
    tag: "GOD'S OWN CRAFTS",
  },
  {
    id: "uttar-pradesh",
    name: "Uttar Pradesh",
    capital: "Lucknow",
    region: "North India",
    craft: "Chikankari & Brassware",
    products: ["Chikankari Embroidery", "Moradabad Brassware", "Banarasi Silk"],
    description:
      "Uttar Pradesh is famous for delicate Chikankari embroidery, Banarasi silk weaving and traditional brass craftsmanship.",
    image:
      "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=700&auto=format&fit=crop",
    tag: "TIMELESS TRADITIONS",
  },
];


function SwadeshiMap() {
  const [selectedState, setSelectedState] = useState(stateData[0]);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeRegion, setActiveRegion] = useState("All India");

  const regions = [
    "All India",
    "North India",
    "South India",
    "East India",
    "West India",
  ];

  const filteredStates = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return stateData.filter((state) => {
      const matchesRegion =
        activeRegion === "All India" || state.region === activeRegion;

      const matchesSearch =
        !term ||
        state.name.toLowerCase().includes(term) ||
        state.craft.toLowerCase().includes(term) ||
        state.products.some((product) =>
          product.toLowerCase().includes(term)
        );

      return matchesRegion && matchesSearch;
    });
  }, [activeRegion, searchTerm]);

  const selectStateByName = (name) => {
    const matchedState = stateData.find(
      (state) => state.name.toLowerCase() === name.toLowerCase()
    );

    if (matchedState) {
      setSelectedState(matchedState);
      return;
    }

    // States without a craft profile can still be selected on the map.
    setSelectedState({
      id: name.toLowerCase().replace(/\s+/g, "-"),
      name,
      capital: "Explore this region",
      region: "India",
      craft: "Regional handicrafts",
      products: ["Traditional Crafts", "Handmade Products"],
      description:
        `Discover the traditional crafts, handmade products and cultural heritage of ${name}.`,
      image:
        "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?w=700&auto=format&fit=crop",
      tag: "INDIAN HERITAGE",
    });
  };

  return (
    <section className="swadeshi-map-section" id="swadeshi-map">
      <div className="map-bg-circle map-circle-one" />
      <div className="map-bg-circle map-circle-two" />

      <div className="swadeshi-map-container">
        <motion.div
          className="swadeshi-map-heading"
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <span className="swadeshi-map-eyebrow">
            <Compass size={15} />
            EXPLORE INDIA THROUGH ITS CRAFTS
          </span>

          <h2>
            One Land.
            <br />
            <span>A Thousand Traditions.</span>
          </h2>

          <p>
            Every region has something extraordinary to offer.
            Explore India's handmade treasures, traditional crafts
            and the stories behind them.
          </p>
        </motion.div>

        <div className="map-toolbar">
          <div className="map-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search state, craft or product..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              aria-label="Search states, crafts or products"
            />

            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="map-region-filters">
            {regions.map((region) => (
              <button
                type="button"
                key={region}
                className={activeRegion === region ? "active" : ""}
                onClick={() => setActiveRegion(region)}
                aria-pressed={activeRegion === region}
              >
                {region}
              </button>
            ))}
          </div>
        </div>

        <div className="swadeshi-map-layout">
          <div className="india-map-board">
            <div className="map-board-top">
              <div>
                <span>THE CULTURAL LANDSCAPE</span>
                <h3>Discover India</h3>
              </div>

              <span className="map-board-label">MADE IN INDIA</span>
            </div>

            <div className="india-map-artwork">
              <div className="india-map-glow" />
              <div className="india-map-watermark">BHARAT</div>

              <div className="india-map-renderer">
                <IndiaMap
                  level="state"
                  tooltip={true}
                  stateFill={(name) =>
                    name === selectedState.name
                      ? "#d9854e"
                      : "#e9d8bd"
                  }
                  onStateClick={(name) => selectStateByName(name)}
                />
              </div>

              <span className="india-art-label india-label-one">
                TRADITION
              </span>
              <span className="india-art-label india-label-two">
                CULTURE
              </span>
              <span className="india-art-label india-label-three">
                CRAFT
              </span>
            </div>

            <div className="map-board-footer">
              <span>
                <span className="map-legend-dot" />
                SELECT A STATE TO EXPLORE
              </span>
              <span>EXPLORE · DISCOVER · CELEBRATE</span>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.aside
              key={selectedState.id}
              className="map-state-details"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -15 }}
              transition={{ duration: 0.25 }}
            >
              <div className="map-detail-image">
                <img
                  src={selectedState.image}
                  alt={`${selectedState.craft} from ${selectedState.name}`}
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />

                <span className="map-detail-tag">
                  <Sparkles size={12} />
                  {selectedState.tag}
                </span>
              </div>

              <div className="map-detail-content">
                <span className="map-detail-region">
                  {selectedState.region}
                </span>

                <h3>{selectedState.name}</h3>

                <div className="map-detail-capital">
                  <MapPin size={14} />
                  Capital: {selectedState.capital}
                </div>

                <div className="map-detail-craft">
                  <Palette size={17} />
                  <span>{selectedState.craft}</span>
                </div>

                <p>{selectedState.description}</p>

                <div className="map-detail-products">
                  <span>REGIONAL TREASURES</span>

                  <div className="map-product-tags">
                    {selectedState.products.map((product) => (
                      <span key={product}>{product}</span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  className="map-explore-button"
                  onClick={() => {
                    document
                      .getElementById("featured-products")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <ShoppingBag size={16} />
                  Explore Indian Products
                  <ArrowUpRight size={17} />
                </button>
              </div>
            </motion.aside>
          </AnimatePresence>
        </div>

        <div className="map-discovery">
          <div className="map-discovery-heading">
            <div>
              <span>DISCOVER BY REGION</span>
              <h3>Explore India's Craft Stories</h3>
            </div>

            <span className="map-result-count">
              {filteredStates.length} REGIONS
            </span>
          </div>

          {filteredStates.length > 0 ? (
            <div className="map-state-list">
              {filteredStates.map((state, index) => (
                <motion.button
                  type="button"
                  key={state.id}
                  className={`map-state-item ${
                    selectedState.id === state.id ? "active" : ""
                  }`}
                  onClick={() => setSelectedState(state)}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.04 }}
                >
                  <span className="map-state-item-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <span className="map-state-item-info">
                    <strong>{state.name}</strong>
                    <small>{state.craft}</small>
                  </span>

                  <ArrowUpRight size={17} />
                </motion.button>
              ))}
            </div>
          ) : (
            <div className="map-empty-state">
              No matching regions found. Try another search.
            </div>
          )}
        </div>

        <div className="map-closing">
          <span className="map-closing-line" />
          <p>
            Every region. Every craft.
            <span> One beautiful India.</span>
          </p>
          <span className="map-closing-line" />
        </div>
      </div>
    </section>
  );
}

export default SwadeshiMap;
