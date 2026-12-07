import type { ComponentProps } from 'react';

import { Field, type FieldLabelProps } from './Field';

type TextFieldProps = ComponentProps<'input'> & FieldLabelProps;

export function TextField({
  label,
  hint,
  id,
  className = '',
  'aria-describedby': describedBy,
  ...props
}: TextFieldProps) {
  return (
    <Field label={label} hint={hint} id={id} describedBy={describedBy}>
      {(controlProps) => (
        <input
          {...props}
          {...controlProps}
          className={`field-control ${className}`}
        />
      )}
    </Field>
  );
}
