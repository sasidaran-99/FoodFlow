import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';
import { getErrorMessage } from '../api/client';
import { AuthInput } from '../components/auth/AuthInput';
import { PasswordStrengthMeter } from '../components/auth/PasswordStrengthMeter';
import {
  RoleSelectorCards,
  PublicRegistrationRole,
} from '../components/auth/RoleSelectorCards';
import {
  UserIcon,
  MailIcon,
  PhoneIcon,
  LockIcon,
  EyeIcon,
  EyeOffIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  SparkleIcon,
} from '../components/auth/AuthIcons';
import heroFoodImg from '../assets/foodflow-hero.jpg';

export type AuthMode = 'login' | 'register';

interface AuthPageProps {
  initialMode?: AuthMode;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[0-9]{10}$/;

const validateEmail = (value: string): string | null => {
  const trimmed = value.trim();
  if (!trimmed) return 'Email address is required.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Please enter a valid email address.';
  return null;
};

const getRoleRedirectPath = (role?: Role | null): string => {
  if (role === 'RESTAURANT_OWNER') return '/owner/restaurants';
  if (role === 'DELIVERY_PARTNER') return '/delivery';
  if (role === 'ADMIN') return '/admin';
  return '/';
};

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register } = useAuth();

  const resolvedRouteMode: AuthMode =
    initialMode ?? (location.pathname === '/register' ? 'register' : 'login');

  const [mode, setMode] = useState<AuthMode>(resolvedRouteMode);

  // Sync tab mode with URL navigation (e.g. clicking Navbar Log In / Sign Up)
  useEffect(() => {
    const pathMode: AuthMode = location.pathname === '/register' ? 'register' : 'login';
    if (!initialMode && pathMode !== mode) {
      setMode(pathMode);
      setApiError(null);
    }
  }, [location.pathname, initialMode, mode]);

  const queryParams = new URLSearchParams(location.search);
  const sessionExpired = mode === 'login' && queryParams.get('expired') === 'true';

  // Shared API & submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginTouched, setLoginTouched] = useState<{ email: boolean; password: boolean }>({
    email: false,
    password: false,
  });

  // Signup state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regRole, setRegRole] = useState<PublicRegistrationRole>('CUSTOMER');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [regTouched, setRegTouched] = useState<{
    name: boolean;
    email: boolean;
    phone: boolean;
    password: boolean;
    confirmPassword: boolean;
    terms: boolean;
  }>({
    name: false,
    email: false,
    phone: false,
    password: false,
    confirmPassword: false,
    terms: false,
  });

  const handleModeSwitch = (targetMode: AuthMode) => {
    if (targetMode === mode || isSubmitting) return;
    setApiError(null);
    setMode(targetMode);
    if (!initialMode) {
      navigate(targetMode === 'register' ? '/register' : '/login', {
        replace: true,
        state: location.state,
      });
    }
  };

  // Inline Login Validation
  const loginErrors = useMemo(() => {
    const emailErr = validateEmail(loginEmail);
    const passwordErr = !loginPassword ? 'Password is required.' : null;
    return { email: emailErr, password: passwordErr };
  }, [loginEmail, loginPassword]);

  const isLoginValid = !loginErrors.email && !loginErrors.password;

  // Inline Signup Validation matching backend RegisterRequest constraints
  const regErrors = useMemo(() => {
    const trimmedName = regName.trim();
    const nameErr = !trimmedName
      ? 'Full name is required.'
      : trimmedName.length < 2
        ? 'Please enter at least 2 characters.'
        : null;

    const emailErr = validateEmail(regEmail);

    const trimmedPhone = regPhone.trim();
    const phoneErr = !trimmedPhone
      ? 'Phone number is required.'
      : !PHONE_REGEX.test(trimmedPhone)
        ? 'Phone number must be exactly 10 digits.'
        : null;

    const passwordErr = !regPassword
      ? 'Password is required.'
      : regPassword.length < 6
        ? 'Password must be at least 6 characters.'
        : null;

    const confirmPasswordErr = !regConfirmPassword
      ? 'Please confirm your password.'
      : regConfirmPassword !== regPassword
        ? 'Passwords do not match.'
        : null;

    const termsErr = !agreedToTerms
      ? 'You must agree to the Terms of Service and Privacy Policy.'
      : null;

    return {
      name: nameErr,
      email: emailErr,
      phone: phoneErr,
      password: passwordErr,
      confirmPassword: confirmPasswordErr,
      terms: termsErr,
    };
  }, [regName, regEmail, regPhone, regPassword, regConfirmPassword, agreedToTerms]);

  const isSignupValid =
    !regErrors.name &&
    !regErrors.email &&
    !regErrors.phone &&
    !regErrors.password &&
    !regErrors.confirmPassword &&
    !regErrors.terms;

  const navigateAfterAuth = (fallbackRole?: Role) => {
    const savedUserStr = localStorage.getItem('foodflow_user');
    const savedUser = savedUserStr ? JSON.parse(savedUserStr) : null;
    const resolvedRole: Role | undefined = savedUser?.role || fallbackRole;

    const from = (location.state as { from?: { pathname: string } })?.from?.pathname;
    if (mode === 'login' && from && from !== '/login' && from !== '/register') {
      navigate(from, { replace: true });
      return;
    }

    navigate(getRoleRedirectPath(resolvedRole), { replace: true });
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginTouched({ email: true, password: true });
    if (!isLoginValid) return;

    setApiError(null);
    setIsSubmitting(true);

    try {
      await login({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      navigateAfterAuth();
    } catch (err) {
      setApiError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegTouched({
      name: true,
      email: true,
      phone: true,
      password: true,
      confirmPassword: true,
      terms: true,
    });
    if (!isSignupValid) return;

    setApiError(null);
    setIsSubmitting(true);

    try {
      await register({
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        phone: regPhone.trim(),
        role: regRole,
      });
      navigateAfterAuth(regRole);
    } catch (err) {
      setApiError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="container auth-split-container">
        {/* Left Column: Food Photography & Warm Brand Showcase (Desktop) */}
        <aside className="auth-hero-panel" aria-label="FoodFlow Brand Highlight">
          <img
            src={heroFoodImg}
            alt="Artisanal wood-fired pizza, gourmet brioche burger, and fresh citrus grain bowl"
            className="auth-hero-image"
          />
          <div className="auth-hero-scrim" />

          <div className="auth-hero-overlay">
            <div className="auth-hero-brand-pill">
              <span className="auth-brand-emoji" aria-hidden="true">🍔</span>
              <span className="auth-brand-label">FoodFlow</span>
              <span className="auth-brand-divider" aria-hidden="true">•</span>
              <span className="auth-brand-sub">Fresh Kitchens Daily</span>
            </div>

            <div className="auth-hero-copy">
              <h1 className="auth-hero-title">Hungry? We&apos;ve got you.</h1>
              <p className="auth-hero-description">
                Discover chef-crafted dishes from neighborhood restaurants, delivered hot with
                real-time kitchen-to-doorstep tracking.
              </p>

              <div className="auth-hero-highlights">
                <span className="hero-highlight-chip">Live Order Updates</span>
                <span className="hero-highlight-chip">Curated Local Menus</span>
                <span className="hero-highlight-chip">Fast Doorstep Delivery</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Column: Unified Login / Sign Up Card */}
        <section className="auth-form-column" aria-label="Authentication">
          <div className="auth-unified-card">
            {/* Subtle promotional pill visible on both desktop card & mobile view */}
            <div className="auth-card-promo-row">
              <span className="auth-card-promo-pill">
                <SparkleIcon size={14} />
                <span>Get 20% off your first order.</span>
              </span>
            </div>

            {/* Header */}
            <div className="auth-card-header">
              <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
              <p>
                {mode === 'login'
                  ? 'Sign in with your email and password to continue.'
                  : 'Choose your FoodFlow role and set up your account in seconds.'}
              </p>
            </div>

            {/* Unified Tab Switcher */}
            <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                id="tab-login"
                aria-selected={mode === 'login'}
                aria-controls="panel-login"
                className={`auth-tab-btn ${mode === 'login' ? 'is-active' : ''}`}
                onClick={() => handleModeSwitch('login')}
                disabled={isSubmitting}
              >
                Log In
              </button>
              <button
                type="button"
                role="tab"
                id="tab-register"
                aria-selected={mode === 'register'}
                aria-controls="panel-register"
                className={`auth-tab-btn ${mode === 'register' ? 'is-active' : ''}`}
                onClick={() => handleModeSwitch('register')}
                disabled={isSubmitting}
              >
                Sign Up
              </button>
            </div>

            {/* Session Expired Notice */}
            {sessionExpired && (
              <div className="auth-banner auth-banner-info" role="status">
                <AlertCircleIcon size={16} />
                <span>Your session expired. Please sign in again to continue.</span>
              </div>
            )}

            {/* Backend Error Feedback */}
            {apiError && (
              <div className="auth-banner auth-banner-error" role="alert">
                <AlertCircleIcon size={17} />
                <span>{apiError}</span>
              </div>
            )}

            {/* Animated Form Pane */}
            {mode === 'login' ? (
              <div
                key="login"
                id="panel-login"
                role="tabpanel"
                aria-labelledby="tab-login"
                className="auth-form-pane"
              >
                <form onSubmit={handleLoginSubmit} noValidate className="auth-form-stack">
                  <AuthInput
                    id="login-email"
                    label="Email Address"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    icon={<MailIcon />}
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      if (apiError) setApiError(null);
                    }}
                    onBlur={() => setLoginTouched((prev) => ({ ...prev, email: true }))}
                    error={loginTouched.email ? loginErrors.email : null}
                    isValid={loginTouched.email && !loginErrors.email}
                    disabled={isSubmitting}
                    required
                  />

                  <AuthInput
                    id="login-password"
                    label="Password"
                    type={showLoginPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    icon={<LockIcon />}
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      if (apiError) setApiError(null);
                    }}
                    onBlur={() => setLoginTouched((prev) => ({ ...prev, password: true }))}
                    error={loginTouched.password ? loginErrors.password : null}
                    disabled={isSubmitting}
                    required
                    trailingAction={
                      <button
                        type="button"
                        className="auth-visibility-btn"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showLoginPassword}
                        disabled={isSubmitting}
                      >
                        {showLoginPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                      </button>
                    }
                  />

                  <button
                    type="submit"
                    className="auth-submit-btn"
                    disabled={!isLoginValid || isSubmitting}
                  >
                    {isSubmitting && <span className="auth-btn-spinner" aria-hidden="true" />}
                    <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
                  </button>
                </form>

                <div className="auth-switch-footer">
                  <span>Don&apos;t have a FoodFlow account?</span>{' '}
                  <button
                    type="button"
                    className="auth-inline-switch-btn"
                    onClick={() => handleModeSwitch('register')}
                    disabled={isSubmitting}
                  >
                    Create one now
                  </button>
                </div>
              </div>
            ) : (
              <div
                key="register"
                id="panel-register"
                role="tabpanel"
                aria-labelledby="tab-register"
                className="auth-form-pane"
              >
                <form onSubmit={handleSignupSubmit} noValidate className="auth-form-stack">
                  <AuthInput
                    id="reg-name"
                    label="Full Name"
                    type="text"
                    autoComplete="name"
                    placeholder="Aarav Sharma"
                    icon={<UserIcon />}
                    value={regName}
                    onChange={(e) => {
                      setRegName(e.target.value);
                      if (apiError) setApiError(null);
                    }}
                    onBlur={() => setRegTouched((prev) => ({ ...prev, name: true }))}
                    error={regTouched.name ? regErrors.name : null}
                    isValid={regTouched.name && !regErrors.name}
                    disabled={isSubmitting}
                    required
                  />

                  <AuthInput
                    id="reg-email"
                    label="Email Address"
                    type="email"
                    autoComplete="email"
                    placeholder="aarav@example.com"
                    icon={<MailIcon />}
                    value={regEmail}
                    onChange={(e) => {
                      setRegEmail(e.target.value);
                      if (apiError) setApiError(null);
                    }}
                    onBlur={() => setRegTouched((prev) => ({ ...prev, email: true }))}
                    error={regTouched.email ? regErrors.email : null}
                    isValid={regTouched.email && !regErrors.email}
                    disabled={isSubmitting}
                    required
                  />

                  <AuthInput
                    id="reg-phone"
                    label="Phone Number"
                    labelMeta={`${regPhone.length}/10 digits`}
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    maxLength={10}
                    placeholder="9876543210"
                    icon={<PhoneIcon />}
                    value={regPhone}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setRegPhone(digitsOnly);
                      if (apiError) setApiError(null);
                    }}
                    onBlur={() => setRegTouched((prev) => ({ ...prev, phone: true }))}
                    error={regTouched.phone ? regErrors.phone : null}
                    isValid={regTouched.phone && !regErrors.phone}
                    hint="10-digit mobile number for order & delivery updates"
                    disabled={isSubmitting}
                    required
                  />

                  <div className="auth-password-block">
                    <AuthInput
                      id="reg-password"
                      label="Password"
                      type={showRegPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Create a strong password"
                      icon={<LockIcon />}
                      value={regPassword}
                      onChange={(e) => {
                        setRegPassword(e.target.value);
                        if (apiError) setApiError(null);
                      }}
                      onBlur={() => setRegTouched((prev) => ({ ...prev, password: true }))}
                      error={regTouched.password ? regErrors.password : null}
                      disabled={isSubmitting}
                      required
                      trailingAction={
                        <button
                          type="button"
                          className="auth-visibility-btn"
                          onClick={() => setShowRegPassword((prev) => !prev)}
                          aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                          aria-pressed={showRegPassword}
                          disabled={isSubmitting}
                        >
                          {showRegPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                        </button>
                      }
                    />
                    <PasswordStrengthMeter password={regPassword} />
                  </div>

                  <AuthInput
                    id="reg-confirm-password"
                    label="Confirm Password"
                    type={showRegConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    icon={<LockIcon />}
                    value={regConfirmPassword}
                    onChange={(e) => {
                      setRegConfirmPassword(e.target.value);
                      if (apiError) setApiError(null);
                    }}
                    onBlur={() =>
                      setRegTouched((prev) => ({ ...prev, confirmPassword: true }))
                    }
                    error={regTouched.confirmPassword ? regErrors.confirmPassword : null}
                    isValid={
                      Boolean(regConfirmPassword) &&
                      !regErrors.confirmPassword &&
                      !regErrors.password
                    }
                    disabled={isSubmitting}
                    required
                    trailingAction={
                      <div className="auth-trailing-cluster">
                        {Boolean(regConfirmPassword) &&
                          !regErrors.confirmPassword &&
                          !regErrors.password && (
                            <span
                              className="auth-match-indicator"
                              title="Passwords match"
                              aria-label="Passwords match"
                            >
                              <CheckCircleIcon size={16} />
                            </span>
                          )}
                        <button
                          type="button"
                          className="auth-visibility-btn"
                          onClick={() => setShowRegConfirmPassword((prev) => !prev)}
                          aria-label={
                            showRegConfirmPassword
                              ? 'Hide confirm password'
                              : 'Show confirm password'
                          }
                          aria-pressed={showRegConfirmPassword}
                          disabled={isSubmitting}
                        >
                          {showRegConfirmPassword ? (
                            <EyeOffIcon size={18} />
                          ) : (
                            <EyeIcon size={18} />
                          )}
                        </button>
                      </div>
                    }
                  />

                  <RoleSelectorCards
                    value={regRole}
                    onChange={setRegRole}
                    disabled={isSubmitting}
                  />

                  <div className="auth-terms-block">
                    <label
                      htmlFor="reg-terms"
                      className={`auth-terms-label ${
                        regTouched.terms && regErrors.terms ? 'has-error' : ''
                      }`}
                    >
                      <input
                        id="reg-terms"
                        type="checkbox"
                        checked={agreedToTerms}
                        onChange={(e) => {
                          setAgreedToTerms(e.target.checked);
                          setRegTouched((prev) => ({ ...prev, terms: true }));
                        }}
                        disabled={isSubmitting}
                        required
                      />
                      <span>I agree to the Terms of Service and Privacy Policy.</span>
                    </label>
                    {regTouched.terms && regErrors.terms && (
                      <p className="auth-field-error" role="alert">
                        <AlertCircleIcon size={14} />
                        <span>{regErrors.terms}</span>
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="auth-submit-btn"
                    disabled={!isSignupValid || isSubmitting}
                  >
                    {isSubmitting && <span className="auth-btn-spinner" aria-hidden="true" />}
                    <span>{isSubmitting ? 'Creating account...' : 'Create Account'}</span>
                  </button>
                </form>

                <div className="auth-switch-footer">
                  <span>Already have an account?</span>{' '}
                  <button
                    type="button"
                    className="auth-inline-switch-btn"
                    onClick={() => handleModeSwitch('login')}
                    disabled={isSubmitting}
                  >
                    Sign in
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
