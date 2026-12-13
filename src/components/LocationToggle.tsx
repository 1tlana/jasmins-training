import type { Location } from '../types';

const OPTIONS: { id: Location; label: string; icon: string }[] = [
  { id: 'gym', label: 'Gym', icon: '🏋️' },
  { id: 'home', label: 'Home', icon: '🏠' },
];

export function LocationToggle({ value, onChange }: { value: Location; onChange: (l: Location) => void }) {
  return (
    <div className="segmented" role="radiogroup" aria-label="Where are you training?">
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          role="radio"
          aria-checked={value === o.id}
          className={value === o.id ? 'on' : ''}
          onClick={() => onChange(o.id)}
        >
          <span aria-hidden>{o.icon}</span> {o.label}
        </button>
      ))}
    </div>
  );
}
