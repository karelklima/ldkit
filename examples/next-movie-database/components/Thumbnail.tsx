export function Thumbnail({ imageUrl }: { imageUrl: string | null }) {
  if (!imageUrl) {
    return <div>No image found</div>;
  }
  return (
    <div>
      {/* External Wikimedia images of any size, not optimized by next/image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageUrl} alt="thumbnail" />
    </div>
  );
}
