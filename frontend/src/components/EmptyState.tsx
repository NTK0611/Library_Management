import type { ReactNode } from 'react';
import '../styles/ui.css';

interface EmptyStateProps {
  title: string;
  hint?: string;
  action?: ReactNode;
}

export default function EmptyState({ title, hint, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      {hint && <p>{hint}</p>}
      {action}
    </div>
  );
}
