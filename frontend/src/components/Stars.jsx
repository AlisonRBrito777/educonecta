export default function Stars({ value, onChange }) {
  return (
    <span className="stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={n <= Math.round(value || 0) ? 'on' : ''}
          onClick={onChange ? () => onChange(n) : undefined}
          style={onChange ? { cursor: 'pointer' } : undefined}
        >★</span>
      ))}
    </span>
  );
}
