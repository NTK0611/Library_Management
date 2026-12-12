import type { ChangeEvent } from 'react'

interface MultiSelectProps {
  label: string
  options: Array<{ id: string; label: string }>
  value: string[]
  onChange: (value: string[]) => void
  disabled?: boolean
}

export default function MultiSelect({ label, options, value, onChange, disabled = false }: MultiSelectProps) {
  const update = (id: string, event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.checked ? [...value, id] : value.filter((item) => item !== id))
  }

  return (
    <fieldset className="multi-select">
      <legend>{label}</legend>
      <div className="multi-select-options">
        {options.map((option) => (
          <label key={option.id}>
            <input
              type="checkbox"
              checked={value.includes(option.id)}
              disabled={disabled}
              onChange={(event) => update(option.id, event)}
            />
            {option.label}
          </label>
        ))}
        {options.length === 0 && <span className="muted">No options available.</span>}
      </div>
    </fieldset>
  )
}
