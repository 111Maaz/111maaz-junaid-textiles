import type { ReactNode } from 'react';

interface AdminHeaderProps {
  children: ReactNode;
  actions?: ReactNode;
}

export function AdminHeader({ children, actions }: AdminHeaderProps) {
  return (
    <header className="border-b border-border px-4 sm:px-6 py-3 sm:py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 w-full">{children}</div>
      {actions ? (
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">{actions}</div>
      ) : null}
    </header>
  );
}
