import { useId } from 'react';
import { cn } from '@lumen/ui/lib/utils';
import { buttonVariants } from '@lumen/ui/components/button';

/** Opens the file dialog and hands over an array, so the same file can be chosen again. */
export function FileButton({ onFiles, variant = 'outline', size, busy, className, children, ...props }) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={cn(
        buttonVariants({ variant, size }),
        'cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring',
        busy && 'pointer-events-none opacity-60',
        className,
      )}
    >
      {children}
      <input
        {...props}
        id={id}
        type="file"
        className="sr-only"
        onChange={(event) => {
          const files = [...event.target.files];
          event.target.value = '';
          if (files.length) onFiles(files);
        }}
      />
    </label>
  );
}
