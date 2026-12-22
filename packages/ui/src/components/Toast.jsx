import { CircleAlertIcon, CircleCheckIcon, XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Toaster, toast } from 'sonner';
import { useTheme } from '@lumen/ui/contexts/ThemeContext';

const DURATION_MS = { success: 5000, withAction: 10_000, error: 12_000 };

const CLASS_NAMES = {
  toast:
    'pointer-events-auto flex w-(--width) items-center gap-3 rounded-md border border-night-line bg-night py-2 pr-2 pl-4 font-sans text-white shadow-float max-sm:w-full',
  content: 'min-w-0 grow py-1',
  title: 'leading-snug font-medium',
  icon: 'shrink-0 [&>svg]:size-5',
  closeButton:
    'order-last grid size-9 shrink-0 cursor-pointer place-items-center rounded-md bg-transparent! text-night-muted pointer-coarse:size-11 hover:bg-white/10! hover:text-white',
};

const withAction = (message, action) =>
  action ? (
    <span className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1">
      <span>{message}</span>
      <span className="[&>*]:inline-flex [&>*]:min-h-9 [&>*]:items-center [&>*]:font-semibold [&>*]:text-white [&>*]:underline [&>*]:decoration-(--brand-dark) [&>*]:decoration-2 [&>*]:underline-offset-4">
        {action}
      </span>
    </span>
  ) : (
    message
  );

const messages = {
  /** `action` is a link or button shown next to the message. */
  success: (message, action) =>
    toast.success(withAction(message, action), {
      duration: action ? DURATION_MS.withAction : DURATION_MS.success,
    }),
  /** Interrupts a screen reader; other messages wait for their turn. */
  error: (message) => toast.error(<span role="alert">{message}</span>, { duration: DURATION_MS.error }),
  dismiss: (id) => toast.dismiss(id),
};

/** Messages over the page and over open dialogs. The timer stops while the pointer or focus is on them. */
export function ToastProvider({ children }) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  return (
    <>
      {children}
      <Toaster
        theme={theme}
        position="bottom-center"
        closeButton
        gap={8}
        visibleToasts={3}
        containerAriaLabel={t('common.notifications')}
        icons={{
          success: <CircleCheckIcon className="text-[#5fd09a]" aria-hidden />,
          error: <CircleAlertIcon className="text-[#ff7a80]" aria-hidden />,
          close: <XIcon className="size-4.5" aria-hidden />,
        }}
        toastOptions={{ unstyled: true, classNames: CLASS_NAMES, closeButtonAriaLabel: t('common.close') }}
        style={{ '--width': '27rem' }}
      />
    </>
  );
}

export const useToast = () => messages;
