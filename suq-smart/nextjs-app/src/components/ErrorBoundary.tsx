'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Language } from '@/types/pos';
import { t } from '@/i18n/translations';

interface Props {
  lang?: Language;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      const lang = this.props.lang ?? 'en';
      return (
        <div className="flex min-h-[100dvh] items-center justify-center bg-slate-950 p-6 text-white">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 p-6 text-center space-y-4">
            <AlertTriangle className="mx-auto h-10 w-10 text-amber-400" />
            <h2 className="text-base font-extrabold">{t(lang, 'errorBoundaryTitle')}</h2>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white"
            >
              <RotateCcw className="h-4 w-4" /> {t(lang, 'errorBoundaryReset')}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
