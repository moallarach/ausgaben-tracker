import React, { useState } from 'react';
import { Wallet } from 'lucide-react';
import appLogo from '../assets/images/finance_wallet_logo_1789640667373.jpg';

interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showShadow?: boolean;
}

export const AppLogo: React.FC<AppLogoProps> = ({
  size = 'md',
  className = '',
  showShadow = true,
}) => {
  const [hasError, setHasError] = useState(false);

  const sizeClasses = {
    sm: 'w-8 h-8 rounded-lg',
    md: 'w-10 h-10 rounded-xl',
    lg: 'w-14 h-14 rounded-xl',
    xl: 'w-16 h-16 sm:w-18 sm:h-18 rounded-2xl',
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-7 h-7',
    xl: 'w-8 h-8',
  };

  return (
    <div
      className={`relative overflow-hidden shrink-0 border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 ${
        sizeClasses[size]
      } ${showShadow ? 'shadow-md ring-2 ring-blue-500/20 dark:ring-blue-400/20' : ''} ${className}`}
    >
      {!hasError ? (
        <img
          src={appLogo}
          alt="Ausgaben-Tracker Finanz-Logo"
          className="w-full h-full object-cover select-none"
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white">
          <Wallet className={iconSizes[size]} />
        </div>
      )}
    </div>
  );
};
