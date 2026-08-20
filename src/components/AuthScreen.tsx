import React, { useState } from 'react';
import {
  Tractor,
  ShoppingCart,
  Phone,
  Mail,
  Lock,
  User as UserIcon,
  MapPin,
  Building2,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Eye,
  EyeOff,
  Globe,
  AlertCircle,
} from 'lucide-react';
import { Language, User } from '../types/index.js';
import { AUTH_TOKEN_STORAGE_KEY } from '../services/api.js';
import { FarmGuardLogo } from './FarmGuardLogo.js';

interface AuthScreenProps {
  onLoginSuccess: (user: User) => void;
  onRegisterSuccess: (user: User) => void;
  lang: Language;
  onToggleLang: () => void;
  demoUsers?: User[];
}

const CAMEROON_REGIONS = [
  'North West',
  'West',
  'Littoral',
  'Centre',
  'South West',
  'Far North',
  'North',
  'Adamawa',
  'East',
  'South',
];

const CAMEROON_POPULAR_MARKETS = [
  'Santa Market, Bamenda (North West)',
  'Foumbot Market Basin (West)',
  'Marché Sandaga, Douala (Littoral)',
  'Marché Mokolo, Yaoundé (Centre)',
  'Marché A & B, Bafoussam (West)',
  'Bamenda Main Market, Mezam (North West)',
  'Buea Town & Muea Market (South West)',
  'Melong Agricultural Market (Littoral)',
  'Kumba Main Market (South West)',
  'Garoua Grand Marché (North)',
];

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onLoginSuccess,
  onRegisterSuccess,
  lang,
  onToggleLang,
}) => {
  const isEn = lang === 'en';
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Login Form States
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [isSubmittingLogin, setIsSubmittingLogin] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Register Form States
  const [regRole, setRegRole] = useState<'farmer' | 'buyer'>('farmer');
  const [regFullName, setRegFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRegion, setRegRegion] = useState('North West');
  const [regLocation, setRegLocation] = useState('Santa Market, Bamenda');
  const [regBusinessName, setRegBusinessName] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  // Handle Login Submit
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const identifier = loginIdentifier.trim();
    const password = loginPassword.trim();

    if (!identifier) {
      setLoginError(
        isEn
          ? 'Please enter your phone number or email address.'
          : 'Veuillez entrer votre numéro de téléphone ou e-mail.'
      );
      return;
    }

    if (!password) {
      setLoginError(
        isEn
          ? 'Please enter your account password.'
          : 'Veuillez entrer votre mot de passe.'
      );
      return;
    }

    setIsSubmittingLogin(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || (isEn ? 'Invalid login credentials.' : 'Identifiants invalides.'));
      }

      if (data.user) {
        localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, data.token);
        onLoginSuccess(data.user);
      }
    } catch (err: any) {
      setLoginError(err.message || (isEn ? 'Failed to log in. Please check credentials.' : 'Échec de connexion.'));
    } finally {
      setIsSubmittingLogin(false);
    }
  };

  // Handle Register Submit
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (!regFullName.trim()) {
      setRegError(isEn ? 'Please enter your full name.' : 'Veuillez entrer votre nom complet.');
      return;
    }

    if (!regPhone.trim() && !regEmail.trim()) {
      setRegError(
        isEn
          ? 'Please enter a valid phone number (e.g. +237 6xx xx xx xx) or email.'
          : 'Veuillez entrer un numéro de téléphone ou e-mail valide.'
      );
      return;
    }

    if (!regPassword || regPassword.length < 6) {
      setRegError(
        isEn
          ? 'Password must be at least 6 characters long.'
          : 'Le mot de passe doit comporter au moins 6 caractères.'
      );
      return;
    }

    setIsSubmittingReg(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: regFullName.trim(),
          phoneNumber: regPhone.trim() || undefined,
          email: regEmail.trim() || undefined,
          password: regPassword.trim(),
          role: regRole,
          region: regRegion,
          location: regLocation,
          businessName: regBusinessName.trim() || undefined,
          preferredLanguage: lang,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || (isEn ? 'Registration failed.' : 'Échec de l’inscription.'));
      }

      if (data.user) {
        localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, data.token);
        onRegisterSuccess(data.user);
      }
    } catch (err: any) {
      setRegError(err.message || (isEn ? 'Could not create account.' : 'Impossible de créer le compte.'));
    } finally {
      setIsSubmittingReg(false);
    }
  };

  // Quick fill helper for testing
  const handleQuickFill = (role: 'farmer' | 'buyer') => {
    if (role === 'farmer') {
      setLoginIdentifier('+237 677 89 45 12');
      setLoginPassword('farmer123');
    } else {
      setLoginIdentifier('+237 675 33 22 11');
      setLoginPassword('buyer123');
    }
    setLoginError(null);
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-emerald-50 via-white to-amber-50 text-slate-900 flex flex-col justify-center items-center p-4 sm:p-6">
      {/* Top Navbar Header */}
      <div className="w-full max-w-md flex items-center justify-between mb-6">
        <div className="flex items-center gap-2.5">
          <FarmGuardLogo className="w-10 h-10 rounded-xl shadow-md" />
          <div>
            <div className="font-extrabold text-base text-emerald-950 tracking-tight">FarmGuard</div>
            <p className="text-[11px] text-emerald-700 font-medium">
              {isEn ? 'Your mobile farm marketplace' : 'Votre marché agricole mobile'}
            </p>
          </div>
        </div>

        <button
          onClick={onToggleLang}
          className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold transition-colors"
        >
          <Globe className="w-3.5 h-3.5 text-amber-400" />
          <span>{lang.toUpperCase()}</span>
        </button>
      </div>

      {/* Main Authentication Card */}
      <div className="w-full max-w-md bg-slate-800/90 border border-slate-700/80 rounded-2xl shadow-xl p-5 sm:p-6 backdrop-blur-sm">
        {/* Toggle Login vs Register */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-900/80 rounded-xl mb-5 border border-slate-700/50">
          <button
            id="auth-tab-login"
            type="button"
            onClick={() => {
              setAuthMode('login');
              setLoginError(null);
            }}
            className={`py-2 text-xs sm:text-sm font-bold rounded-lg transition-all ${
              authMode === 'login'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {isEn ? 'Log In' : 'Connexion'}
          </button>
          <button
            id="auth-tab-register"
            type="button"
            onClick={() => {
              setAuthMode('register');
              setRegError(null);
            }}
            className={`py-2 text-xs sm:text-sm font-bold rounded-lg transition-all ${
              authMode === 'register'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {isEn ? 'Create Account' : 'Créer un Compte'}
          </button>
        </div>

        {/* --- LOGIN VIEW --- */}
        {authMode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {loginError && (
              <div className="p-3 bg-red-950/80 border border-red-500/50 text-red-200 rounded-xl text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {isEn ? 'Phone Number or Email' : 'Numéro de Téléphone ou E-mail'}
              </label>
              <div className="relative">
                <input
                  id="login-identifier-input"
                  type="text"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder={isEn ? '+237 6xx xx xx xx or name@domain.cm' : '+237 6xx xx xx xx ou email'}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  required
                />
                <Phone className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {isEn ? 'Password' : 'Mot de Passe'}
              </label>
              <div className="relative">
                <input
                  id="login-password-input"
                  type={showLoginPassword ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              id="login-submit-btn"
              type="submit"
              disabled={isSubmittingLogin}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
            >
              {isSubmittingLogin ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isEn ? 'Sign In' : 'Se Connecter'}</span>
                </>
              )}
            </button>

            {/* Quick Demo Credentials Picker for Review */}
            <div className="mt-4 pt-4 border-t border-slate-700/60">
              <p className="text-[11px] text-slate-400 font-medium mb-2 text-center">
                {isEn ? 'Quick Login Test Credentials:' : 'Identifiants de test rapide :'}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickFill('farmer')}
                  className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-900 border border-emerald-700/40 text-left text-xs transition-colors"
                >
                  <div className="font-bold text-emerald-400 flex items-center gap-1">
                    <Tractor className="w-3 h-3" /> Farmer Tanyi
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">Santa (Potato/Maize)</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickFill('buyer')}
                  className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-900 border border-amber-600/40 text-left text-xs transition-colors"
                >
                  <div className="font-bold text-amber-400 flex items-center gap-1">
                    <ShoppingCart className="w-3 h-3" /> Buyer Grace
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">Douala Sandaga</div>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* --- REGISTER VIEW --- */}
        {authMode === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
            {regError && (
              <div className="p-3 bg-red-950/80 border border-red-500/50 text-red-200 rounded-xl text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{regError}</span>
              </div>
            )}

            {/* Role Selector Card */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {isEn ? 'Choose Your Account Type' : 'Type de Compte'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  id="reg-role-farmer"
                  onClick={() => setRegRole('farmer')}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    regRole === 'farmer'
                      ? 'bg-emerald-950/90 border-emerald-500 text-white shadow-sm'
                      : 'bg-slate-900/60 border-slate-700 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <Tractor className={`w-4 h-4 ${regRole === 'farmer' ? 'text-emerald-400' : 'text-slate-500'}`} />
                    {regRole === 'farmer' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  </div>
                  <div className="font-bold text-xs text-emerald-300">{isEn ? 'Farmer / Producer' : 'Agriculteur'}</div>
                  <p className="text-[10px] text-slate-400 leading-tight mt-0.5">
                    {isEn ? 'Sell crops & AI leaf disease doctor' : 'Vente récoltes & diagnostic feuilles'}
                  </p>
                </button>

                <button
                  type="button"
                  id="reg-role-buyer"
                  onClick={() => setRegRole('buyer')}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    regRole === 'buyer'
                      ? 'bg-amber-950/90 border-amber-500 text-white shadow-sm'
                      : 'bg-slate-900/60 border-slate-700 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <ShoppingCart className={`w-4 h-4 ${regRole === 'buyer' ? 'text-amber-400' : 'text-slate-500'}`} />
                    {regRole === 'buyer' && <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />}
                  </div>
                  <div className="font-bold text-xs text-amber-300">{isEn ? 'Buyer / Wholesaler' : 'Acheteur / Grossiste'}</div>
                  <p className="text-[10px] text-slate-400 leading-tight mt-0.5">
                    {isEn ? 'Source bulk produce directly' : 'Approvisionnement & demandes d’achat'}
                  </p>
                </button>
              </div>
            </div>

            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {isEn ? 'Full Name' : 'Nom Complet'} <span className="text-red-400">*</span>
              </label>
              <input
                id="reg-fullname-input"
                type="text"
                value={regFullName}
                onChange={(e) => setRegFullName(e.target.value)}
                placeholder={regRole === 'farmer' ? 'e.g. Foncha Bernard' : 'e.g. Mballa Christine'}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            {/* Phone & Region */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {isEn ? 'Phone Number' : 'Numéro de Téléphone'} <span className="text-red-400">*</span>
                </label>
                <input
                  id="reg-phone-input"
                  type="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+237 6xx xx xx xx"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {isEn ? 'Region' : 'Région'}
                </label>
                <select
                  id="reg-region-select"
                  value={regRegion}
                  onChange={(e) => setRegRegion(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-emerald-500"
                >
                  {CAMEROON_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Market / Location */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {isEn ? 'Primary Market or Town' : 'Marché ou Localité'}
              </label>
              <select
                id="reg-location-select"
                value={regLocation}
                onChange={(e) => setRegLocation(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                {CAMEROON_POPULAR_MARKETS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {isEn ? 'Create Password (min 6 characters)' : 'Créer un Mot de Passe'} <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-password-input"
                  type={showRegPassword ? 'text' : 'password'}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowRegPassword(!showRegPassword)}
                  className="absolute right-3 top-2 text-slate-400 hover:text-slate-200"
                >
                  {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              id="register-submit-btn"
              type="submit"
              disabled={isSubmittingReg}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 mt-3 disabled:opacity-50"
            >
              {isSubmittingReg ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isEn ? 'Complete Registration' : 'Valider l’Inscription'}</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* Security Guarantee Footer Note */}
      <div className="mt-5 text-center text-slate-500 text-[11px] flex items-center justify-center gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
        <span>{isEn ? 'Your marketplace data is protected.' : 'Vos données de marché sont protégées.'}</span>
      </div>
    </div>
  );
};
