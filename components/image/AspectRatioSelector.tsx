const RATIOS = [
  { label: '9:16', value: '9:16' },
  { label: '4:5', value: '4:5' },
  { label: '1:1', value: '1:1' },
  { label: '16:9', value: '16:9' },
]

interface Props {
  value: string
  onChange: (ratio: string) => void
}

export default function AspectRatioSelector({ value, onChange }: Props) {
  return (
    <div className="flex gap-2">
      {RATIOS.map(r => (
        <button
          key={r.value}
          onClick={() => onChange(r.value)}
          className={`px-3 py-1.5 text-xs uppercase tracking-widest border transition-colors ${
            value === r.value
              ? 'border-[#c9a84c] text-[#c9a84c] bg-[#1a1a1a]'
              : 'border-[#2a2a2a] text-[#7a7570] hover:border-[#7a7570] hover:text-[#f0ede8]'
          }`}
          style={{ fontFamily: 'var(--font-mono), monospace' }}
        >
          {r.label}
        </button>
      ))}
    </div>
  )
}
