import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import ProductCard from "./ProductCard";
import { ProductGridSkeleton, EmptyState } from "../common/StateViews";
import "./FeaturedProducts.css";

const FeaturedProducts = ({
  products = [],
  categories = [],
  loading = false,
  eyebrow = "THE SHOP",
  title = "Made here.",
  highlight = "Loved everywhere.",
  subtitle = "Discover thoughtfully crafted products from India's finest verified makers.",
  showFilters = true,
}) => {
  const [activeFilter, setActiveFilter] = useState("All");
  const [sortBy, setSortBy] = useState("featured");

  const filterNames = useMemo(() => {
    const names = categories.slice(0, 5).map((c) => c.name);
    return ["All", ...names];
  }, [categories]);

  const filteredProducts = useMemo(() => {
    return products
      .filter(
        (product) =>
          activeFilter === "All" ||
          product.category?.name === activeFilter
      )
      .sort((a, b) => {
        const priceA = a.discountPricePaise || a.pricePaise || 0;
        const priceB = b.discountPricePaise || b.pricePaise || 0;
        if (sortBy === "low") return priceA - priceB;
        if (sortBy === "high") return priceB - priceA;
        if (sortBy === "new") return new Date(b.createdAt) - new Date(a.createdAt);
        return (b.soldCount || 0) - (a.soldCount || 0);
      });
  }, [products, activeFilter, sortBy]);

  return (
    <section className="featured-section" id="featured-products">
      <div className="featured-container">
        <div className="featured-header">
          <div className="featured-title-group">
            <span className="featured-eyebrow">{eyebrow}</span>
            <h2>
              {title} <span>{highlight}</span>
            </h2>
            <p>{subtitle}</p>
          </div>

          <Link to="/discover" className="featured-view-all">
            View all products
            <ArrowUpRight size={18} strokeWidth={2.5} />
          </Link>
        </div>

        {showFilters && (
          <div className="featured-toolbar">
            <div className="featured-filters">
              {filterNames.map((filter) => (
                <button
                  type="button"
                  key={filter}
                  className={`filter-btn ${activeFilter === filter ? "active" : ""}`}
                  onClick={() => setActiveFilter(filter)}
                  aria-pressed={activeFilter === filter}
                >
                  {filter}
                </button>
              ))}
            </div>

            <div className="featured-sort">
              <label htmlFor="product-sort">Sort by</label>
              <select
                id="product-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="featured">Featured</option>
                <option value="new">New Arrivals</option>
                <option value="low">Price: Low to High</option>
                <option value="high">Price: High to Low</option>
              </select>
            </div>
          </div>
        )}

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : filteredProducts.length === 0 ? (
          <EmptyState
            title="No handcrafted pieces match this filter"
            description="Browse our full catalog to explore crafts across India."
            action={
              <Link
                to="/discover"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
              >
                Explore Marketplace
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product._id || product.id} product={product} />
            ))}
          </div>
        )}

        <div className="featured-bottom-note">
          Every purchase directly supports a verified Indian artisan.
        </div>
      </div>
    </section>
  );
};

export default FeaturedProducts;
