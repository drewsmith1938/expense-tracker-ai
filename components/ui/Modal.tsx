'use client';

import { ReactNode, useEffect, useState } from 'react';
import { X } from 'lucide-react';

const MODAL_STYLES = `
  @keyframes modal-backdrop-in {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes modal-panel-in {
    from { opacity: 0; transform: scale(0.95) translateY(8px); }
    to   { opacity: 1; transform: scale(1)    translateY(0);   }
  }
  .modal-backdrop-enter {
    animation: modal-backdrop-in 200ms ease-out both;
  }
  .modal-panel-enter {
    animation: modal-panel-in 220ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }
`;

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: 'md' | 'lg';
}

export function Modal({ isOpen, onClose, title, children, size = 'md' }: ModalProps) {
  // `mounted` keeps the DOM node alive during the exit transition.
  // `closing` triggers the exit CSS transition.
  const [mounted, setMounted] = useState(isOpen);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const t = setTimeout(() => {
        setClosing(false);
        setMounted(true);
      }, 0);
      return () => clearTimeout(t);
    } else if (mounted) {
      // Defer to avoid synchronous setState in effect
      const tStart = setTimeout(() => setClosing(true), 0);
      const tEnd = setTimeout(() => {
        setMounted(false);
        setClosing(false);
      }, 200);
      return () => {
        clearTimeout(tStart);
        clearTimeout(tEnd);
      };
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!mounted) return null;

  return (
    <>
      <style>{MODAL_STYLES}</style>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <div
          className={`absolute inset-0 bg-black/40 backdrop-blur-sm ${
            closing
              ? 'transition-opacity duration-200 opacity-0'
              : 'modal-backdrop-enter'
          }`}
          onClick={onClose}
        />
        {/* Panel */}
        <div
          className={`relative bg-white rounded-2xl shadow-2xl w-full max-h-[90vh] overflow-y-auto ${
            size === 'lg' ? 'max-w-lg' : 'max-w-md'
          } ${
            closing
              ? 'transition-all duration-200 opacity-0 scale-95 translate-y-2'
              : 'modal-panel-enter'
          }`}
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          </div>
          <div className="px-6 py-5">{children}</div>
        </div>
      </div>
    </>
  );
}
