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
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#ffffff] text-[#3a3a3a] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-[#cccccc] bg-[#f5f5f5] p-8">
            <p className="text-[12px] tracking-[0.1em] uppercase text-[#636262] mb-2">
              Source Store
            </p>
            <h1 className="font-display-serif text-[32px] leading-tight text-[#333232] mb-4">
              Something needs attention
            </h1>
            <p className="text-[14px] text-[#636262] mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="ss-btn-outline"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
