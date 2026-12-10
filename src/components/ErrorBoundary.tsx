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
      message: error.message || 'An unexpected studio error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let displayMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed && parsed.error) {
          displayMessage = `${parsed.error} (${parsed.operationType ?? 'operation'} on ${parsed.path ?? 'studio'})`;
        }
      } catch {
        // Use raw message when not serialized FirestoreErrorInfo
      }

      return (
        <div className="min-h-screen bg-[#0A0A0C] text-[#F4F2EE] flex items-center justify-center px-6">
          <div className="max-w-lg w-full bg-[#141418] border border-white/10 rounded-2xl p-8 space-y-5">
            <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF6A]">
              Studio Recovery
            </p>
            <h2 className="font-display text-3xl text-[#F4F2EE]">
              Unable to complete studio request
            </h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed break-words">
              {displayMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#D4AF6A] text-[#0A0A0C] rounded-lg hover:bg-[#E2C185] transition-colors cursor-pointer"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
