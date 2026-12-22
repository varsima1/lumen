import { CircleAlertIcon } from 'lucide-react';

/** General message of a form, announced when it appears. */
export function FormError({ form, children = form?.formState.errors.root?.message }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2.5 border-l-2 border-danger py-1 pl-3 font-medium text-danger">
      <CircleAlertIcon className="mt-0.5 size-5 shrink-0" aria-hidden />
      {children}
    </p>
  );
}
