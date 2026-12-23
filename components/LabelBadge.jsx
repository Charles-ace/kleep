const CLASS_BY_LABEL = {
  REAL: "real",
  DEMO: "demo",
  "STAND-IN": "standin",
  PLACEHOLDER: "placeholder",
};

export default function LabelBadge({ label, title }) {
  const key = CLASS_BY_LABEL[label] ?? "standin";
  return (
    <span className={`badge badge-${key}`} title={title}>
      {label}
    </span>
  );
}
