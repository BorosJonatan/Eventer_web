import { useId, type ReactNode } from 'react';

export type FieldLabelProps = {
  label: string;
  hint?: string;
};

type FieldControlProps = {
  id: string;
  'aria-describedby'?: string;
};

type FieldProps = FieldLabelProps & {
  id?: string;
  describedBy?: string;
  children: (controlProps: FieldControlProps) => ReactNode;
};

export function Field({ label, hint, id, describedBy, children }: FieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const descriptions = [describedBy, hintId].filter(Boolean).join(' ');

  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={fieldId} className="text-sm font-semibold">
        {label}
      </label>
      {children({ id: fieldId, 'aria-describedby': descriptions || undefined })}
      {hint && (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
