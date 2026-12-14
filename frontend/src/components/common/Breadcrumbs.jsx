import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

function Breadcrumbs({ items = [] }) {
  if (!items.length) return null;
  return (
    <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-xs sm:text-sm text-[var(--muted)] mb-5">
      <Link to="/" className="hover:text-[var(--primary)] transition-colors">
        Home
      </Link>
      {items.map((item, idx) => (
        <span key={item.label || idx} className="inline-flex items-center gap-1.5">
          <ChevronRight size={14} />
          {item.to ? (
            <Link to={item.to} className="hover:text-[var(--primary)] transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="text-[var(--text-primary)] font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export default Breadcrumbs;
