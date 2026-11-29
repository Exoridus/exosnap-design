import { useEffect, useState, type InputHTMLAttributes } from 'react';
/** Keep incomplete CSS in the field while only validated values reach the canvas. */
export function PropertyInput({
  value,
  onChange,
  onBlur,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  const [draft, setDraft] = useState(String(value ?? ''));
  useEffect(() => setDraft(String(value ?? '')), [value]);
  return (
    <input
      {...props}
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value);
        onChange?.(event);
      }}
      onBlur={(event) => {
        setDraft(String(value ?? ''));
        onBlur?.(event);
      }}
    />
  );
}
