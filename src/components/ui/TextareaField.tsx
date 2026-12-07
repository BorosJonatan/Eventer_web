import type { ComponentProps } from 'react';

import { Field, type FieldLabelProps } from './Field';

type TextareaFieldProps = ComponentProps<'textarea'> & FieldLabelProps;

export function TextareaField({
  label,
  hint,
  id,
  rows = 4,
  className = '',
  'aria-describedby': describedBy,
  ...props
}: TextareaFieldProps) {
  return (
    <Field label={label} hint={hint} id={id} describedBy={describedBy}>
      {(controlProps) => (
        <textarea
          {...props}
          {...controlProps}
          rows={rows}
          className={`field-control resize-y ${className}`}
        />
      )}
    </Field>
  );
}
