import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Une erreur inattendue est survenue.',
    };
  }

  override componentDidCatch(error: Error) {
    console.error('ESP ErrorBoundary caught:', error);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F6F2] text-[#14191D] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4">
            <h1 className="font-display text-2xl font-medium">
              Un incident est survenu
            </h1>
            <p className="text-sm text-[#4D5760] leading-relaxed">
              Rechargez la page pour reprendre votre parcours. Si le problème persiste, vérifiez votre connexion ou vos droits d’accès.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 py-2.5 bg-[#1C5D4E] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Recharger l’application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
