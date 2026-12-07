import type { ComponentProps } from 'react';

const toneClasses = {
  success: 'bg-success-soft text-success-ink',
  error: 'bg-error-soft text-error-ink',
};

type AlertProps = Omit<ComponentProps<'div'>, 'role'> & {
  tone: keyof typeof toneClasses;
};

export function Alert({ tone, className = '', ...props }: AlertProps) {
  return (
    <div
      {...props}
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-control px-3 py-2 text-sm leading-relaxed empty:sr-only ${toneClasses[tone]} ${className}`}
    />
  );
}
