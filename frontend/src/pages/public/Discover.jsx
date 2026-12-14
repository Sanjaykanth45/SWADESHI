// Full product discovery marketplace with debounced search, MongoDB filters, sorting, and pagination.

import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X, ChevronLeft, ChevronRight } from "lucide-react";

import MainLayout from "../../layouts/MainLayout";
import PageHeader from "../../components/common/PageHeader";
import ProductCard from "../../components/product/ProductCard";
import { ProductGridSkeleton, EmptyState, ErrorState } from "../../components/common/StateViews";
import { productService } from "../../services/productService";
import { getApiErrorMessage } from "../../services/api";
import { INDIAN_STATES } from "../../utils/formatters";

function Discover() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [debouncedQ, setDebouncedQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [stateFilter, setStateFilter] = useState(searchParams.get("state") || "all");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [minRating, setMinRating] = useState(searchParams.get("minRating") || "");
  const [inStock, setInStock] = useState(searchParams.get("inStock") === "true");
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [page, setPage] = useState(Number(searchParams.get("page")) || 1);

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Sync URL query params -> local state on navigation
  useEffect(() => {
    const nextQ = searchParams.get("q") || "";
    setQ(nextQ);
    setDebouncedQ(nextQ);
    setCategory(searchParams.get("category") || "all");
    setStateFilter(searchParams.get("state") || "all");
    setSort(searchParams.get("sort") || "newest");
    setPage(Number(searchParams.get("page")) || 1);
  }, [searchParams]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    productService
      .getCategories()
      .then((cats) => setCategories(cats || []))
      .catch(() => {});
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        page,
        limit: 12,
        sort,
      };
      if (debouncedQ) params.q = debouncedQ;
      if (category && category !== "all") params.category = category;
      if (stateFilter && stateFilter !== "all") params.state = stateFilter;
      if (minPrice) params.minPrice = minPrice;
      if (maxPrice) params.maxPrice = maxPrice;
      if (minRating) params.minRating = minRating;
      if (inStock) params.inStock = "true";

      const res = await productService.getProducts(params);
      setProducts(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch marketplace products."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ, category, stateFilter, minPrice, maxPrice, minRating, inStock, sort, page]);

  const updateFilterParam = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (!v || v === "all" || v === "false") next.delete(k);
      else next.set(k, String(v));
    });
    next.set("page", "1");
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setQ("");
    setDebouncedQ("");
    setCategory("all");
    setStateFilter("all");
    setMinPrice("");
    setMaxPrice("");
    setMinRating("");
    setInStock(false);
    setSort("newest");
    setPage(1);
    setSearchParams({});
  };

  const filterSidebar = (
    <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-lg font-semibold text-[#242A25]">Filters</h2>
        <button
          type="button"
          onClick={clearAllFilters}
          className="text-xs font-semibold text-[#B85C38] hover:underline"
        >
          Clear All
        </button>
      </div>

      {/* Category */}
      <div>
        <label htmlFor="filter-category" className="block text-xs font-semibold uppercase tracking-wider text-[#73796F] mb-2">
          Craft Category
        </label>
        <select
          id="filter-category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
            updateFilterParam({ category: e.target.value });
          }}
          className="w-full rounded-xl border border-[#E8E5DC] px-3 py-2.5 text-sm bg-[#F8F6F0]/60 focus:outline-none focus:border-[#164C3A]"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat.slug}>
              {cat.name} ({cat.productCount || 0})
            </option>
          ))}
        </select>
      </div>

      {/* State / Region */}
      <div>
        <label htmlFor="filter-state" className="block text-xs font-semibold uppercase tracking-wider text-[#73796F] mb-2">
          State / Region
        </label>
        <select
          id="filter-state"
          value={stateFilter}
          onChange={(e) => {
            setStateFilter(e.target.value);
            setPage(1);
            updateFilterParam({ state: e.target.value });
          }}
          className="w-full rounded-xl border border-[#E8E5DC] px-3 py-2.5 text-sm bg-[#F8F6F0]/60 focus:outline-none focus:border-[#164C3A]"
        >
          <option value="all">All Indian States</option>
          {INDIAN_STATES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div>
        <span className="block text-xs font-semibold uppercase tracking-wider text-[#73796F] mb-2">
          Price Range (₹)
        </span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min ₹"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm focus:outline-none focus:border-[#164C3A]"
          />
          <input
            type="number"
            min="0"
            placeholder="Max ₹"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm focus:outline-none focus:border-[#164C3A]"
          />
        </div>
      </div>

      {/* Minimum Rating */}
      <div>
        <label htmlFor="filter-rating" className="block text-xs font-semibold uppercase tracking-wider text-[#73796F] mb-2">
          Customer Rating
        </label>
        <select
          id="filter-rating"
          value={minRating}
          onChange={(e) => {
            setMinRating(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-xl border border-[#E8E5DC] px-3 py-2.5 text-sm bg-[#F8F6F0]/60 focus:outline-none focus:border-[#164C3A]"
        >
          <option value="">Any Rating</option>
          <option value="4">4★ & above</option>
          <option value="3">3★ & above</option>
        </select>
      </div>

      {/* Availability */}
      <label className="flex items-center gap-2.5 text-sm font-medium text-[#242A25] cursor-pointer">
        <input
          type="checkbox"
          checked={inStock}
          onChange={(e) => {
            setInStock(e.target.checked);
            setPage(1);
          }}
          className="w-4 h-4 accent-[#164C3A]"
        />
        <span>In Stock / Made-to-Order Only</span>
      </label>
    </div>
  );

  return (
    <MainLayout>
      <PageHeader
        eyebrow="HANDCRAFTED MARKETPLACE"
        title="Discover Indian Handicrafts"
        subtitle="Explore authentic handmade textiles, pottery, brassware, folk art, and regional treasures directly from verified Indian artisans."
        breadcrumbs={[{ label: "Discover Marketplace" }]}
      />

      <main className="max-w-7xl mx-auto px-5 sm:px-8 py-8">
        {/* Search & Sort Toolbar */}
        <div className="bg-white rounded-2xl border border-[#E8E5DC] p-3 sm:p-4 mb-6 flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#73796F]" />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search by product name, craft technique, or artisan studio..."
              aria-label="Search marketplace products"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#F8F6F0] border border-transparent focus:border-[#164C3A] focus:bg-white text-sm focus:outline-none"
            />
            {q && (
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  setDebouncedQ("");
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#73796F] hover:text-[#242A25]"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E8E5DC] text-sm font-medium"
            >
              <SlidersHorizontal size={16} /> Filters
            </button>

            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm font-medium bg-white focus:outline-none focus:border-[#164C3A]"
            >
              <option value="newest">Sort: Newest</option>
              <option value="popularity">Sort: Popularity</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className={`lg:col-span-3 ${mobileFiltersOpen ? "block" : "hidden lg:block"}`}>
            {filterSidebar}
          </aside>

          <section className="lg:col-span-9">
            <div className="flex items-center justify-between mb-4 text-sm text-[#73796F]">
              <span>
                Showing <strong className="text-[#242A25]">{products.length}</strong> of{" "}
                <strong className="text-[#242A25]">{pagination.total || 0}</strong> handcrafted products
              </span>
            </div>

            {loading ? (
              <ProductGridSkeleton count={6} />
            ) : error ? (
              <ErrorState message={error} onRetry={fetchProducts} />
            ) : products.length === 0 ? (
              <EmptyState
                title="No crafts match your current filters"
                description="Try clearing a filter or searching for another Indian craft or state."
                action={
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-5 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
                  >
                    Clear All Filters
                  </button>
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {products.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>

                {pagination.totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-[#E8E5DC] bg-white text-sm font-medium disabled:opacity-40"
                    >
                      <ChevronLeft size={16} /> Previous
                    </button>
                    <span className="text-sm font-medium text-[#242A25]">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-[#E8E5DC] bg-white text-sm font-medium disabled:opacity-40"
                    >
                      Next <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </main>
    </MainLayout>
  );
}

export default Discover;
