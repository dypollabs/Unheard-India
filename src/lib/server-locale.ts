import { cookies } from 'next/headers';
import { LOCALE_COOKIE_NAME, resolveLocale } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

export async function getRequestLocale(): Promise<Locale> {
  const store = await cookies();
  return resolveLocale(store.get(LOCALE_COOKIE_NAME)?.value);
}
