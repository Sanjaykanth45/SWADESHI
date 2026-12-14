function Button({
  children,
  variant = "primary",
  className = "",
  type = "button",
  ...props
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed";
  const styles =
    variant === "outline"
      ? "border border-[#164C3A] text-[#164C3A] hover:bg-[#E8F0EB]"
      : variant === "secondary"
      ? "bg-[#B85C38] text-white hover:bg-[#9c4b2b]"
      : variant === "ghost"
      ? "text-[#242A25] hover:bg-[#F8F6F0]"
      : "bg-[#164C3A] text-white hover:bg-[#103A2C]";

  return (
    <button type={type} className={`${base} ${styles} ${className}`} {...props}>
      {children}
    </button>
  );
}

export default Button;
