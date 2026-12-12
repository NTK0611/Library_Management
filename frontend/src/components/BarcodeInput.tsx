import type { FormEvent } from 'react'

interface BarcodeInputProps {
  value: string
  onChange: (value: string) => void
  onScan: (barcode: string) => void
  label?: string
  placeholder?: string
}

export default function BarcodeInput({
  value,
  onChange,
  onScan,
  label = 'Scan or enter barcode',
  placeholder = 'Scan barcode using a USB reader',
}: BarcodeInputProps) {
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const barcode = value.trim()
    if (barcode) {
      onScan(barcode)
      onChange('')
    }
  }

  return (
    <form className="barcode-input" onSubmit={submit}>
      <label>
        {label}
        <input
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
        />
      </label>
      <button className="btn secondary" type="submit">Add scanned copy</button>
    </form>
  )
}
