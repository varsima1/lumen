import { useTranslation } from 'react-i18next';
import { applyServerErrors } from '@lumen/shared-utils/forms';

/** Submit handler that sends the values and places server errors at their fields or above the form. */
export function useSubmit(form, mutation, onSuccess) {
  const { t } = useTranslation();
  return (event) => {
    // The message above the form belongs to no input and would block the next attempt.
    form.clearErrors('root');
    return form.handleSubmit((values) =>
      mutation.mutate(values, {
        onSuccess,
        onError(error) {
          const message = applyServerErrors(error, form, t);
          if (message) form.setError('root', { message });
        },
      }),
    )(event);
  };
}
