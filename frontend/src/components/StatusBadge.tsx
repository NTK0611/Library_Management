import '../styles/ui.css';

type Tone = 'success' | 'warning' | 'danger' | 'neutral';

const tones: Record<string, Tone> = {
  AVAILABLE: 'success',
  RETURNED: 'success',
  PAID: 'success',
  ACTIVE: 'success',
  BORROWING: 'warning',
  RESERVED: 'warning',
  UNPAID: 'warning',
  OVERDUE: 'danger',
  LOST: 'danger',
  DAMAGED: 'danger',
};

export default function StatusBadge({ status }: { status: string }) {
  const tone = tones[status.toUpperCase()] ?? 'neutral';
  const text = status.replace(/_/g, ' ').toLowerCase();
  return <span className={`badge ${tone}`}>{text}</span>;
}
