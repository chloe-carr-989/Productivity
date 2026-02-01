export default function GameBanner({ title, image, gradient }) {
  // if an image is provided, show it as a background banner
  if (image) {
    return (
      <div
        className="w-full h-48 rounded-lg mb-6 bg-cover bg-center shadow-lg relative overflow-hidden"
        style={{ backgroundImage: `url(${image})` }}
      >
        {/* subtle dark overlay for text readability */}
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
          <h2 className="text-4xl font-bold text-white drop-shadow-lg tracking-wide">
            {title}
          </h2>
        </div>
      </div>
    );
  }

  // fallback: gradient banner
  return (
    <div
      className={`w-full h-48 mb-6 rounded-lg flex items-center justify-center shadow-lg ${gradient}`}
    >
      <h2 className="text-4xl font-bold text-white drop-shadow-lg tracking-wide">
        {title}
      </h2>
    </div>
  );
}
