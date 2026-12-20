// Обёртка над Meta Pixel (fbq). Безопасна, если пиксель заблокирован блокировщиком рекламы.
type Fbq = (...args: unknown[]) => void;

export function track(event: string, params?: Record<string, unknown>): void {
  try {
    const fbq = (window as unknown as { fbq?: Fbq }).fbq;
    if (typeof fbq === 'function') fbq('track', event, params);
  } catch {
    // трекинг никогда не должен ломать сайт
  }
}
