'use client';

import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface SecretInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  leftIcon?: React.ReactNode;
}

export function SecretInput({ leftIcon, className = '', ...rest }: SecretInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative flex items-center">
      {leftIcon && (
        <span className="pointer-events-none absolute left-3 flex items-center text-slate-400">
          {leftIcon}
        </span>
      )}
      <input
        {...rest}
        type={visible ? 'text' : 'password'}
        className={`${leftIcon ? 'pl-9' : 'pl-3'} pr-10 ${className}`}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide value' : 'Show value'}
        className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700"
      >
        {visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
      </button>
    </div>
  );
}
