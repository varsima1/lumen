import { useTranslation } from 'react-i18next';
import { applyServerErrors } from '@lumen/shared-utils/forms';

/** Connects a form to a mutation and shows server errors next to the fields or above the button. */
export function useSubmit(form, mutation, onSuccess) {
  const { t } = useTranslation();
  const submit = form.handleSubmit((values) =>
    mutation.mutate(values, {
      onSuccess,
      onError: (error) => {
        const text = applyServerErrors(error, form, t);
        if (text) form.setError('root', { message: text });
      },
    }),
  );
  return submit;
}

export const FormError = ({ form }) =>
  form.formState.errors.root ? (
    <p role="alert" className="border-l-2 border-danger py-1 pl-4 font-medium text-danger">
      {form.formState.errors.root.message}
    </p>
  ) : null;
