import React from 'react';
import { registrarErrorSilencioso } from '../firebase';
import { translateNow } from '../i18n';
import { BinderClip } from './DinkyMotifs';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || translateNow('errorBoundary.unexpected'),
    };
  }

  override componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    void registrarErrorSilencioso({
      error,
      contexto: 'ErrorBoundary (renderizado de interfaz)',
      stackExtra: [error?.stack ?? '', errorInfo?.componentStack ?? '']
        .filter(Boolean)
        .join('\n'),
    });
  }

  override render() {
    if (this.state.hasError) {
      let readableMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          readableMessage = `${parsed.error} (${translateNow('errorBoundary.operation')}: ${parsed.operationType ?? translateNow('errorBoundary.unknown')})`;
        }
      } catch {
        // Not JSON, keep message as-is
      }

      return (
        <div className="min-h-screen dinky-bg-slate flex items-center justify-center p-6">
          <div className="max-w-lg w-full dinky-paper-sheet p-8">
            <BinderClip />
            <h1 className="font-heading text-xl font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              {translateNow('errorBoundary.title')}
            </h1>
            <p className="mt-3 text-sm text-[var(--color-texto-oscuro-suave)] leading-relaxed">
              {readableMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-4 py-2 text-sm font-medium bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] rounded-[4px] hover:bg-[var(--color-superficie-oscura)] transition-colors whitespace-nowrap"
            >
              {translateNow('errorBoundary.reload')}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
