import React, { useState } from 'react';
import {
  X,
  Cloud,
  CloudOff,
  Laptop,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  LogIn,
  LogOut,
  Mail,
  Lock,
  UserPlus,
  UploadCloud,
} from 'lucide-react';
import { AppLogo } from './AppLogo';
import { StorageService } from '../services/storageService';
import { AppUser } from '../types';

interface SyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AppUser | null;
}

type AuthMode = 'login' | 'signup';

export const SyncModal: React.FC<SyncModalProps> = ({ isOpen, onClose, currentUser }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!isOpen) return null;

  const cloudEnabled = StorageService.isCloudEnabled;
  const localExpenseCount = StorageService.getLocalExpenses().length;

  const resetMessages = () => {
    setError(null);
    setInfo(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!email.trim() || !email.includes('@')) {
      setError('Bitte gib eine gültige E-Mail-Adresse ein.');
      return;
    }
    if (password.length < 6) {
      setError('Das Passwort muss mindestens 6 Zeichen lang sein.');
      return;
    }

    try {
      setLoading(true);
      if (mode === 'login') {
        await StorageService.login(email, password);
        onClose();
      } else {
        const result = await StorageService.signUp(email, password);
        if (result.needsEmailConfirmation) {
          setInfo(
            'Konto erstellt. Bitte bestätige jetzt die E-Mail, die wir dir geschickt haben, und melde dich danach an.'
          );
          setPassword('');
        } else {
          onClose();
        }
      }
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : 'Unbekannter Fehler';
      if (message.toLowerCase().includes('invalid login credentials')) {
        setError('E-Mail oder Passwort ist falsch.');
      } else if (message.toLowerCase().includes('already registered')) {
        setError('Diese E-Mail-Adresse ist bereits registriert. Bitte melde dich an.');
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      setLoading(true);
      resetMessages();
      await StorageService.logout();
    } catch (err) {
      console.error(err);
      setError('Abmeldung fehlgeschlagen.');
    } finally {
      setLoading(false);
    }
  };

  const handleMigrateLocalData = async () => {
    try {
      setLoading(true);
      resetMessages();
      const count = await StorageService.migrateLocalDataToCloud();
      setInfo(
        count > 0
          ? `${count} lokal gespeicherte ${count === 1 ? 'Ausgabe wurde' : 'Ausgaben wurden'} in die Cloud übernommen.`
          : 'Es sind keine lokalen Ausgaben zum Übernehmen vorhanden.'
      );
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Übernahme der lokalen Daten fehlgeschlagen.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150 transition-colors duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AppLogo size="sm" showShadow={false} />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Geräteübergreifende Synchronisation
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {cloudEnabled ? 'Supabase Cloud-Speicherung' : 'Aktuell nur lokal gespeichert'}
              </p>
            </div>
          </div>
          <button
            id="close-sync-modal-btn"
            onClick={onClose}
            aria-label="Schließen"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 rounded-xl text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="p-3 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900/60 rounded-xl text-xs font-semibold text-blue-700 dark:text-blue-300 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          {!cloudEnabled && (
            <div className="space-y-3">
              <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-xl text-xs text-amber-800 dark:text-amber-300 space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <CloudOff className="w-4 h-4" />
                  <span>Cloud-Sync noch nicht eingerichtet</span>
                </div>
                <p>
                  Die App funktioniert vollständig offline und speichert deine Ausgaben auf diesem
                  Gerät. Für den Abgleich zwischen Smartphone und PC müssen beim Build die
                  Umgebungsvariablen <code>VITE_SUPABASE_URL</code> und{' '}
                  <code>VITE_SUPABASE_ANON_KEY</code> gesetzt und die Seite neu deployed werden.
                </p>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Die komplette Anleitung steht in der Datei{' '}
                <strong>ANLEITUNG-SUPABASE-NETLIFY.md</strong> im Projekt.
              </p>
            </div>
          )}

          {cloudEnabled && currentUser && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-xl">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <span>Cloud-Synchronisation ist aktiv</span>
                </div>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
                  Deine Ausgaben und Budget-Einstellungen werden in Echtzeit mit Supabase
                  synchronisiert und sind auf all deinen Geräten verfügbar.
                </p>
                <div className="mt-3 pt-3 border-t border-emerald-200/60 dark:border-emerald-900/50 text-xs text-emerald-900 dark:text-emerald-200 font-medium">
                  Angemeldet als: <span className="font-bold">{currentUser.email}</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <Laptop className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Echtzeit-Abgleich auf Smartphone & PC</span>
                </div>
              </div>

              {localExpenseCount > 0 && (
                <button
                  type="button"
                  onClick={handleMigrateLocalData}
                  disabled={loading}
                  className="w-full py-2 px-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>
                    {loading
                      ? 'Wird hochgeladen...'
                      : `${localExpenseCount} lokale ${localExpenseCount === 1 ? 'Ausgabe' : 'Ausgaben'} in die Cloud übernehmen`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleLogout}
                disabled={loading}
                className="w-full py-2 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-rose-600 dark:hover:text-rose-400 transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Abmelden</span>
              </button>
            </div>
          )}

          {cloudEnabled && !currentUser && (
            <div className="space-y-4">
              <div className="p-4 bg-blue-50/60 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/50 rounded-xl space-y-2 text-xs text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 text-sm">
                  <Cloud className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Automatische Echtzeit-Synchronisation</span>
                </div>
                <p>
                  Melde dich mit deiner E-Mail-Adresse an, um deine Ausgaben und Monatsberichte
                  sicher in deiner persönlichen Cloud-Datenbank zu speichern.
                </p>
                <div className="flex items-center gap-2 pt-1 font-semibold text-slate-800 dark:text-slate-200">
                  <Smartphone className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Auf dem Smartphone & Laptop immer auf demselben Stand</span>
                </div>
              </div>

              <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    resetMessages();
                  }}
                  className={`flex-1 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Anmelden
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    resetMessages();
                  }}
                  className={`flex-1 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Neues Konto
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    E-Mail
                  </span>
                  <div className="mt-1 relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@beispiel.de"
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Passwort
                  </span>
                  <div className="mt-1 relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mindestens 6 Zeichen"
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white text-xs font-bold shadow-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {mode === 'login' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                  <span>
                    {loading
                      ? 'Bitte warten...'
                      : mode === 'login'
                        ? 'Anmelden & synchronisieren'
                        : 'Konto erstellen'}
                  </span>
                </button>
              </form>

              <div className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                🔒 <strong>Privat & Sicher:</strong> Deine Daten sind per Datenbank-Zugriffsregel
                (Row Level Security) an dein Konto gekoppelt und für Dritte nicht einsehbar.
              </div>
            </div>
          )}

          {!cloudEnabled && (
            <div className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-600 dark:text-slate-300">
              <Smartphone className="w-4 h-4 text-slate-400" />
              <Laptop className="w-4 h-4 text-slate-400" />
              <span>Ohne Cloud werden Daten nur auf diesem Gerät gespeichert.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
