// Consistent loading skeleton, empty state, and error state components.

import { AlertCircle, PackageOpen, RefreshCw } from "lucide-react";

export function ProductGridSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-2xl border border-[var(--border)] overflow-hidden animate-pulse"
        >
          <div className="aspect-[4/3] bg-[var(--background)]" />
          <div className="p-4 space-y-3">
            <div className="h-3 w-1/2 bg-[var(--background)] rounded" />
            <div className="h-5 w-4/5 bg-[var(--background)] rounded" />
            <div className="h-4 w-1/3 bg-[var(--background)] rounded" />
            <div className="h-10 w-full bg-[var(--background)] rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon = PackageOpen, title, description, action }) {
  return (
    <div className="bg-white rounded-2xl border border-[var(--border)] px-6 py-14 text-center max-w-lg mx-auto my-6">
      <div className="w-14 h-14 rounded-2xl bg-[var(--background)] text-[var(--primary)] flex items-center justify-center mx-auto mb-4">
        <Icon size={28} />
      </div>
      <h3 className="font-serif text-xl font-semibold text-[var(--text-primary)] mb-2">{title}</h3>
      {description && <p className="text-sm text-[var(--muted)] mb-5">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message = "Unable to load data.", onRetry }) {
  return (
    <div className="bg-[#FFF5F2] rounded-2xl border border-[var(--border)]/30 px-6 py-10 text-center max-w-lg mx-auto my-6">
      <AlertCircle size={32} className="text-[var(--secondary)] mx-auto mb-3" />
      <h3 className="font-serif text-lg font-semibold text-[var(--text-primary)] mb-1">Something went wrong</h3>
      <p className="text-sm text-[var(--muted)] mb-4">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-sm font-semibold hover:bg-[var(--primary-dark)]"
        >
          <RefreshCw size={15} /> Try Again
        </button>
      )}
    </div>
  );
}
