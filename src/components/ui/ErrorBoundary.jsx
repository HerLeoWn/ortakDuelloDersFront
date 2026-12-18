import React from 'react';
import ErrorScreen from './ErrorScreen';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorCode: 500 };
  }

  static getDerivedStateFromError() {
    return { hasError: true, errorCode: 500 };
  }

  componentDidCatch(error) {
    console.error('Uygulama hata yakaladı:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0b0d12] flex items-center justify-center">
          <ErrorScreen
            code={this.state.errorCode}
            onRetry={() => window.location.reload()}
            onGoHome={() => {
              this.setState({ hasError: false });
              window.location.href = '/';
            }}
          />
        </div>
      );
    }
    return this.props.children;
  }
}
