import type { Attachment } from 'svelte/attachments';

/**
 * Fade-in on first scroll into view (`{@attach reveal}` on an element with the
 * `atlas-reveal` class). Elements already on screen, and reduced motion, skip it.
 */
export const reveal: Attachment<HTMLElement> = (el) => {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	if (el.getBoundingClientRect().top < innerHeight) return;
	el.classList.add('reveal-wait');
	const observer = new IntersectionObserver(
		([entry]) => {
			if (entry.isIntersecting) {
				el.classList.remove('reveal-wait');
				observer.disconnect();
			}
		},
		{ threshold: 0.08 }
	);
	observer.observe(el);
	return () => observer.disconnect();
};
