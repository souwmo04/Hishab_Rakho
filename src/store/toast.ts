import { create } from 'zustand';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'neutral' | 'warning' | 'error';
  action?: { label: string; run: () => void };
}

export interface ConfirmRequest {
  title: string;
  body?: string;
  confirmLabel: string;
  resolve: (ok: boolean) => void;
}

interface FeedbackState {
  toast: ToastMessage | null;
  confirm: ConfirmRequest | null;
}

export const useFeedback = create<FeedbackState>(() => ({ toast: null, confirm: null }));

let nextId = 1;

export function showToast(text: string, options: Partial<Pick<ToastMessage, 'tone' | 'action'>> = {}): void {
  useFeedback.setState({ toast: { id: nextId++, text, tone: options.tone ?? 'neutral', action: options.action } });
}

export const hideToast = () => useFeedback.setState({ toast: null });

export function askConfirm(request: Omit<ConfirmRequest, 'resolve'>): Promise<boolean> {
  return new Promise((resolve) => {
    useFeedback.setState({
      confirm: {
        ...request,
        resolve: (ok) => {
          useFeedback.setState({ confirm: null });
          resolve(ok);
        },
      },
    });
  });
}
