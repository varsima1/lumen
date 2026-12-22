import { useRef } from 'react';

/** A menu disappears after its item opened a dialog, so focus belongs to the button of that menu. */
function lastingElement(element) {
  const menu = element?.closest?.('[role=menu]');
  return menu ? document.getElementById(menu.getAttribute('aria-labelledby')) : element;
}

/**
 * Focus handling for dialogs that are opened by state instead of a Radix trigger. Focus starts at
 * `initialFocus`, an element marked `data-autofocus`, or the dialog itself, and returns where it was.
 */
export function useFocusReturn(initialFocus) {
  const previous = useRef(null);
  return {
    onOpenAutoFocus(event) {
      previous.current = lastingElement(document.activeElement);
      event.preventDefault();
      const dialog = event.currentTarget;
      const target = initialFocus?.current ?? dialog.querySelector('[data-autofocus]') ?? dialog;
      target.focus({ preventScroll: true });
    },
    onCloseAutoFocus(event) {
      event.preventDefault();
      if (previous.current?.isConnected) previous.current.focus({ preventScroll: true });
    },
  };
}

/** Messages float above dialogs: using one must not close the dialog below it. */
export const keepOpenForToasts = (event) => {
  if (event.target.closest?.('[data-sonner-toaster]')) event.preventDefault();
};
