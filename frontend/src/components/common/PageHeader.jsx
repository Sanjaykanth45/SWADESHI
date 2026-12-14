
import Breadcrumbs from "./Breadcrumbs";

function PageHeader({
  eyebrow,
  title,
  subtitle,
  breadcrumbs = [],
  actions = null,
}) {
  return (
    <section className="w-full border-b border-[var(--border)] bg-[var(--background)] py-7 sm:py-9 lg:py-10">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {breadcrumbs.length > 0 && (
          <div className="mb-5">
            <Breadcrumbs items={breadcrumbs} />
          </div>
        )}

        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="min-w-0">
            {eyebrow && (
              <span className="mb-2 inline-block text-[11px] font-bold uppercase tracking-[0.22em] text-[#B85C38] sm:text-xs">
                {eyebrow}
              </span>
            )}

            <h1 className="font-serif text-3xl font-bold leading-tight text-[#242A25] sm:text-4xl lg:text-[42px]">
              {title}
            </h1>

            {subtitle && (
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#73796F] sm:text-base">
                {subtitle}
              </p>
            )}
          </div>

          {actions && (
            <div className="flex shrink-0 items-center gap-3">
              {actions}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default PageHeader;
