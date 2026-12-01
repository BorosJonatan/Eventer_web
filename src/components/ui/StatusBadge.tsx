import type { ComponentProps } from 'react';

const toneClasses = {
  neutral: 'bg-brand-soft text-brand-dark',
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
};

type StatusBadgeProps = ComponentProps<'span'> & {
  tone?: keyof typeof toneClasses;
};

export function StatusBadge({
  tone = 'neutral',
  className = '',
  ...props
}: StatusBadgeProps) {
  return (
    <span
      {...props}
      className={`inline-block rounded-lg px-2.5 py-1 text-sm leading-tight font-medium ${toneClasses[tone]} ${className}`}
    />
  );
}
