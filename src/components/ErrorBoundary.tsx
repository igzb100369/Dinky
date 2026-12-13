import React from 'react';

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
      message: error?.message || 'Ha ocurrido un error inesperado.',
    };
  }

  override render() {
    if (this.state.hasError) {
      let readableMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          readableMessage = `${parsed.error} (Operación: ${parsed.operationType ?? 'desconocida'})`;
        }
      } catch {
        // Not JSON, keep message as-is
      }

      return (
        <div className="min-h-screen bg-[#F7F6F3] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E5E3DD] rounded-xl p-8">
            <h1 className="text-xl font-semibold text-[#141413]">
              Ocurrió un error en la aplicación
            </h1>
            <p className="mt-3 text-sm text-[#5C5B57] leading-relaxed">
              {readableMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-4 py-2 text-sm font-medium bg-[#141413] text-white rounded-lg hover:bg-[#2B2B29] transition-colors whitespace-nowrap"
            >
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
