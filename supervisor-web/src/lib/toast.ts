export type ToastKind = 'ok' | 'err'
export const toast = (msg: string, kind: ToastKind = 'ok') =>
  window.dispatchEvent(new CustomEvent('toast', { detail: { msg, kind } }))
