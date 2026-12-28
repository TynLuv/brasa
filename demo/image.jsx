export default function Image({ alt, src, width, height, loading, className }) {
  return (
    <img
      alt={alt}
      src={src}
      width={width}
      height={height}
      loading={loading}
      className={className}
    />
  );
}
