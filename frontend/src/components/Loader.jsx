export default function Loader() {
  return (
    <div className="loader-overlay">
      <div className="loader-ring">
        <div></div><div></div><div></div><div></div>
      </div>
      <p className="loader-text">Loading UniPlatform...</p>
    </div>
  );
}