import React from 'react';
import { AlertCircleIcon } from './AuthIcons';

interface AuthInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id'> {
  id: string;
  label: string;
  icon: React.ReactNode;
  error?: string | null;
  hint?: string;
  labelMeta?: React.ReactNode;
  trailingAction?: React.ReactNode;
  isValid?: boolean;
}

export const AuthInput: React.FC<AuthInputProps> = ({
  id,
  label,
  icon,
  error,
  hint,
  labelMeta,
  trailingAction,
  isValid,
  className = '',
  ...inputProps
}) => {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className={`auth-field ${error ? 'has-error' : ''} ${isValid ? 'is-valid' : ''}`}>
      <div className="auth-label-row">
        <label htmlFor={id} className="auth-label">
          {label}
        </label>
        {labelMeta && <span className="auth-label-meta">{labelMeta}</span>}
      </div>

      <div className="auth-input-shell">
        <span className="auth-input-icon">{icon}</span>
        <input
          id={id}
          className={`auth-input ${trailingAction ? 'has-trailing' : ''} ${className}`}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...inputProps}
        />
        {trailingAction && <div className="auth-input-trailing">{trailingAction}</div>}
      </div>

      {error ? (
        <p id={errorId} className="auth-field-error" role="alert">
          <AlertCircleIcon size={14} />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={hintId} className="auth-field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
};
