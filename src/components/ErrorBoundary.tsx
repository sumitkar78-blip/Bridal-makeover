import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught UI error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF7F2] text-[#252321] flex items-center justify-center px-6">
          <div className="max-w-md text-center space-y-4">
            <h1 className="font-serif text-3xl font-medium">Something paused briefly</h1>
            <p className="text-sm text-[#786F66] leading-relaxed">
              We encountered an unexpected display issue. Please reload the page or return home to continue your appointment.
            </p>
            <button
              onClick={() => window.location.assign('/')}
              className="px-6 py-2.5 text-xs tracking-wide bg-[#252321] text-[#FAF7F2] hover:bg-[#3A3531] transition-colors"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
