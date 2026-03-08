export default function InlineLoader({ text = "Loading..." }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span className="mini-spinner" />
      <span className="muted">{text}</span>
    </div>
  );
}
