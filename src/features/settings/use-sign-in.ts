import { useState } from 'react';

import { useI18n } from '@/hooks/use-i18n';
import type { MessageKey } from '@/i18n';
import { signIn, type CloudCopy } from '@/store/account';
import { askConfirm, showToast } from '@/store/toast';

const ERRORS: MessageKey[] = ['sign_in_not_ready', 'backup_invalid', 'backup_newer', 'save_first'];
const accountError = (error: unknown): MessageKey => ERRORS.find((k) => error instanceof Error && error.message === k) ?? 'cloud_unreachable';

/** Account work with one busy flag, and errors told to the user in one place. */
export function useAccountWork() {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  /** Undefined when it failed. */
  const run = async <T,>(work: () => Promise<T>): Promise<T | undefined> => {
    setBusy(true);
    try {
      return await work();
    } catch (error) {
      showToast(t(accountError(error)), { tone: 'error' });
      return undefined;
    } finally {
      setBusy(false);
    }
  };
  /** Undefined when cancelled or failed, null when the account is new, otherwise the records it holds. */
  const enter = (): Promise<CloudCopy | null | undefined> =>
    run(() => signIn((owner, email) => askConfirm({ title: t('mix_q'), body: t('mix_body', { owner, email }), confirmLabel: t('mix_yes') })));
  return { busy, run, enter };
}
