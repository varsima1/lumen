import { useEffect, useRef } from 'react';

/** Title of a sign-in step. It takes the focus when a later step replaces the one before it. */
export function AuthHeading({ title, text, takeFocus = false }) {
  const ref = useRef(null);
  useEffect(() => {
    document.title = `${title} · Lumen Automotive`;
    if (takeFocus) ref.current?.focus();
  }, [title, takeFocus]);
  return (
    <div className="mb-7">
      <h1 ref={ref} tabIndex={-1} className="type-title outline-none">
        {title}
      </h1>
      {text && <p className="mt-3 text-muted-foreground">{text}</p>}
    </div>
  );
}
