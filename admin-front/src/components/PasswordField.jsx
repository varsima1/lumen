import { useState } from 'react';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { TextField } from '@lumen/ui/components/Field';
import { IconButton } from '@lumen/ui/components/IconButton';

export function PasswordField(props) {
  const { t } = useTranslation();
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOffIcon : EyeIcon;
  return (
    <TextField
      {...props}
      type={shown ? 'text' : 'password'}
      autoCapitalize="none"
      spellCheck={false}
      suffix={
        <IconButton
          label={t(shown ? 'admin.login.hidePassword' : 'admin.login.showPassword')}
          className="-mr-3"
          onClick={() => setShown(!shown)}
        >
          <Icon strokeWidth={1.75} aria-hidden />
        </IconButton>
      }
    />
  );
}
