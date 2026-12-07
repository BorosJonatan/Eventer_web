import type { ComponentProps } from 'react';

type PanelProps = ComponentProps<'div'> & {
  padded?: boolean;
};

export function Panel({ padded = true, className = '', ...props }: PanelProps) {
  const paddingClasses = padded ? 'p-5 sm:p-6' : '';

  return (
    <div
      {...props}
      className={`rounded-panel border border-line bg-surface ${paddingClasses} ${className}`}
    />
  );
}
