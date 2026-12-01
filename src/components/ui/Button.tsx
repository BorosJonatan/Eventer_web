import type { ComponentProps } from 'react';

const variantClasses = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
};

type ButtonProps = ComponentProps<'button'> & {
  variant?: keyof typeof variantClasses;
};

export function Button({
  variant = 'primary',
  type = 'button',
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`${variantClasses[variant]} ${className}`}
    />
  );
}
