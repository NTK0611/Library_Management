import '../styles/ui.css';

type Tone = 'success' | 'warning' | 'danger' | 'neutral';

const tones: Record<string, Tone> = {
  AVAILABLE: 'success',
  RETURNED: 'success',
  PAID: 'success',
  ACTIVE: 'success',
  FULFILLED: 'success',
  BORROWING: 'warning',
  BORROWED: 'warning',
  RESERVED: 'warning',
  PENDING: 'warning',
  READY: 'warning',
  UNPAID: 'warning',
  OVERDUE: 'danger',
  LOST: 'danger',
  DAMAGED: 'danger',
  EXPIRED: 'danger',
  LOCKED: 'danger',
  CANCELLED: 'neutral',
};

export default function StatusBadge({ status }: { status: string }) {
  const tone = tones[status.toUpperCase()] ?? 'neutral';
  const text = status.replace(/_/g, ' ').toLowerCase();
  return <span className={`badge ${tone}`}>{text}</span>;
}
