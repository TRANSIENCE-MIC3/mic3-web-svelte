/** Only same-origin paths, so `?callbackUrl=` can't be used as an open redirect. */
export function safeCallbackUrl(value: string | null | undefined, fallback = '/dashboard') {
	if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
		return fallback;
	}
	return value;
}
