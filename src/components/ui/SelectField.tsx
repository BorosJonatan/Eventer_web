import type { ComponentProps } from 'react';

import { Field, type FieldLabelProps } from './Field';

type SelectFieldProps = ComponentProps<'select'> & FieldLabelProps;

export function SelectField({
  label,
  hint,
  id,
  className = '',
  'aria-describedby': describedBy,
  ...props
}: SelectFieldProps) {
  return (
    <Field label={label} hint={hint} id={id} describedBy={describedBy}>
      {(controlProps) => (
        <select
          {...props}
          {...controlProps}
          className={`field-control ${className}`}
        />
      )}
    </Field>
  );
}
