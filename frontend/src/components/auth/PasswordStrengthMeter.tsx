import React from 'react';

interface PasswordStrengthMeterProps {
  password: string;
}

interface StrengthEvaluation {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  tone: 'weak' | 'fair' | 'good' | 'strong';
  suggestion: string;
}

export const evaluatePasswordStrength = (password: string): StrengthEvaluation => {
  if (!password) {
    return {
      score: 0,
      label: '',
      tone: 'weak',
      suggestion: 'Minimum 6 characters required',
    };
  }

  if (password.length < 6) {
    return {
      score: 1,
      label: 'Too short',
      tone: 'weak',
      suggestion: `Add ${6 - password.length} more character${6 - password.length === 1 ? '' : 's'}`,
    };
  }

  let criteriaMet = 0;
  const hasLongLength = password.length >= 8;
  const hasMixedCase = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  if (hasLongLength) criteriaMet++;
  if (hasMixedCase) criteriaMet++;
  if (hasNumber) criteriaMet++;
  if (hasSpecial) criteriaMet++;

  if (criteriaMet <= 1) {
    return {
      score: 1,
      label: 'Weak',
      tone: 'weak',
      suggestion: 'Mix upper & lowercase letters, numbers, or symbols',
    };
  }
  if (criteriaMet === 2) {
    return {
      score: 2,
      label: 'Fair',
      tone: 'fair',
      suggestion: !hasSpecial ? 'Add a symbol (!@#$) to strengthen' : 'Make it 8+ characters',
    };
  }
  if (criteriaMet === 3) {
    return {
      score: 3,
      label: 'Good',
      tone: 'good',
      suggestion: 'Almost there — strong protection',
    };
  }
  return {
    score: 4,
    label: 'Strong',
    tone: 'strong',
    suggestion: 'Great password strength',
  };
};

export const PasswordStrengthMeter: React.FC<PasswordStrengthMeterProps> = ({ password }) => {
  if (!password) {
    return null;
  }

  const { score, label, tone, suggestion } = evaluatePasswordStrength(password);

  return (
    <div className="password-strength" aria-live="polite">
      <div className="strength-bars" role="presentation">
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={`strength-segment ${segment <= score ? `filled tone-${tone}` : ''}`}
          />
        ))}
      </div>
      <div className="strength-meta">
        <span className={`strength-label tone-${tone}`}>{label}</span>
        <span className="strength-suggestion">{suggestion}</span>
      </div>
    </div>
  );
};
