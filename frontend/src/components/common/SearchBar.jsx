// Reusable search bar component.

import { useState } from "react";
import { Search, Sparkles } from "lucide-react";

const SearchBar = ({ onSearch }) => {
  const [query, setQuery] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (query.trim()) {
      onSearch?.(query.trim());
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-2xl bg-white rounded-xl shadow-lg border border-[#E8E5DC] p-2 flex items-center gap-2"
    >
      <Search className="text-[#164C3A] ml-3 shrink-0" size={21} />

      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search Indian products, crafts, brands..."
        className="flex-1 min-w-0 outline-none bg-transparent text-sm text-gray-700 placeholder:text-gray-400 py-3"
      />

      <button
        type="submit"
        className="bg-[#164C3A] hover:bg-[#103A2C] text-white px-5 py-3 rounded-lg flex items-center gap-2 text-sm font-semibold transition-all"
      >
        <Sparkles size={16} />
        <span>Explore</span>
      </button>
    </form>
  );
};

export default SearchBar;
