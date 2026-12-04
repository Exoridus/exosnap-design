import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react';
/** Keep incomplete CSS in the field while only validated values reach the canvas. */
export function PropertyInput({
  value,
  onChange,
  onFocus,
  onBlur,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  const [draft, setDraft] = useState(String(value ?? ''));
  const focused = useRef(false);
  const edited = useRef(false);
  useEffect(() => {
    // A validated numeric echo can normalize an unfinished draft, such as -0 to 0.
    if (!focused.current || !edited.current) setDraft(String(value ?? ''));
  }, [value]);
  return (
    <input
      {...props}
      value={draft}
      onFocus={(event) => {
        focused.current = true;
        edited.current = false;
        onFocus?.(event);
      }}
      onChange={(event) => {
        edited.current = true;
        setDraft(event.target.value);
        onChange?.(event);
      }}
      onBlur={(event) => {
        focused.current = false;
        edited.current = false;
        setDraft(String(value ?? ''));
        onBlur?.(event);
      }}
    />
  );
}
