function Loader({ label = "Loading SWADESHI..." }) {
  return (
    <div className="min-h-[45vh] flex flex-col items-center justify-center gap-3 py-12">
      <div className="w-10 h-10 rounded-full border-3 border-[#E8E5DC] border-t-[#164C3A] animate-spin" />
      <p className="text-sm font-medium text-[#73796F]">{label}</p>
    </div>
  );
}

export default Loader;
