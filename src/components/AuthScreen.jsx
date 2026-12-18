import React, { useState } from 'react';
import { apiRequest } from '../services/socket';
import BrandLogo from './ui/BrandLogo';
import {
  Mail, Lock, User, ArrowRight, KeyRound, CheckCircle2,
  ArrowLeft, ShieldCheck, AlertCircle, Loader2, RefreshCw,
  Eye, EyeOff, Check, Info
} from 'lucide-react';

export default function AuthScreen({ onAuthSuccess, initialMode = 'login', onBackToLanding }) {
  // 'login' | 'register' | 'verify' | 'forgot' | 'verify_reset' | 'reset'
  const [authMode, setAuthMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmRegisterPassword, setConfirmRegisterPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const activePwd = authMode === 'reset' ? newPassword : password;
  const pwdChecks = {
    length: activePwd.length >= 6,
    upper: /[A-Z]/.test(activePwd),
    number: /[0-9]/.test(activePwd),
    symbol: /[^A-Za-z0-9]/.test(activePwd)
  };
  const pwdScore = Object.values(pwdChecks).filter(Boolean).length;
  const strengthLevels = [
    { label: 'Çok Zayıf', color: 'bg-rose-500' },
    { label: 'Zayıf', color: 'bg-rose-500' },
    { label: 'Orta', color: 'bg-amber-500' },
    { label: 'İyi', color: 'bg-sky-500' },
    { label: 'Çok Güçlü', color: 'bg-emerald-500' }
  ];
  const strength = strengthLevels[pwdScore];

  const clearAlerts = () => {
    setErrorMsg('');
    setInfoMsg('');
  };

  const switchMode = (mode) => {
    setAuthMode(mode);
    clearAlerts();
    setShowPassword(false);
    setShowConfirmPassword(false);
    if (mode === 'login' || mode === 'register' || mode === 'forgot') {
      setCode('');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  const handleLoginOrRegister = async (e) => {
    e.preventDefault();
    clearAlerts();

    if (authMode === 'register') {
      if (name.trim().length < 2) {
        setErrorMsg('Lütfen en az 2 karakterli bir ad veya takma ad gir.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Şifren en az 6 karakter olmalı.');
        return;
      }
      if (password !== confirmRegisterPassword) {
        setErrorMsg('Girdiğin şifreler birbiriyle eşleşmiyor.');
        return;
      }
      if (!acceptedTerms) {
        setErrorMsg('Devam etmek için kullanım koşullarını onaylamalısın.');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload = authMode === 'register'
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (data.requiresVerification) {
        setEmail(data.email || email);
        setInfoMsg(data.message || 'Doğrulama kodu e-posta adresine gönderildi.');
        setAuthMode('verify');
        return;
      }

      localStorage.setItem('bc_token', data.token);
      localStorage.setItem('bc_user', JSON.stringify(data.user));
      onAuthSuccess({ user: data.user, isNewUser: authMode === 'register' });
    } catch (err) {
      if (err.message && err.message.toLowerCase().includes('doğrulamalısın')) {
        setInfoMsg('E-posta adresin henüz doğrulanmamış. Kodu girerek tamamlayabilirsin.');
        setAuthMode('verify');
      } else {
        setErrorMsg(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    clearAlerts();
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email, code })
      });
      localStorage.setItem('bc_token', data.token);
      localStorage.setItem('bc_user', JSON.stringify(data.user));
      onAuthSuccess({ user: data.user, isNewUser: true });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    clearAlerts();
    setResending(true);
    try {
      const data = await apiRequest('/api/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      setInfoMsg(data.message || 'Yeni doğrulama kodu gönderildi.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setResending(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    clearAlerts();
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      setInfoMsg(data.message || 'Şifre sıfırlama kodu gönderildi.');
      setCode('');
      setAuthMode('verify_reset');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendResetCode = async () => {
    clearAlerts();
    setResending(true);
    try {
      const data = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      setInfoMsg(data.message || 'Yeni sıfırlama kodu gönderildi.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setResending(false);
    }
  };

  const handleVerifyResetCode = async (e) => {
    e.preventDefault();
    clearAlerts();
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/verify-reset-code', {
        method: 'POST',
        body: JSON.stringify({ email, code })
      });
      setInfoMsg(data.message || 'Kod doğrulandı. Şimdi yeni şifreni belirleyebilirsin.');
      setNewPassword('');
      setConfirmPassword('');
      setAuthMode('reset');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    clearAlerts();

    if (newPassword.length < 6) {
      setErrorMsg('Yeni şifre en az 6 karakter olmalı.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Girdiğin şifreler birbiriyle eşleşmiyor.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, code, newPassword })
      });
      setInfoMsg(data.message || 'Şifren güncellendi. Giriş yapabilirsin.');
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setCode('');
      setAuthMode('login');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadingLabel = {
    login: 'Giriş yapılıyor...',
    register: 'Doğrulama kodu gönderiliyor...',
    verify: 'E-posta doğrulanıyor...',
    forgot: 'Sıfırlama kodu gönderiliyor...',
    verify_reset: 'Kod doğrulanıyor...',
    reset: 'Şifren güncelleniyor...'
  }[authMode] || 'Yükleniyor...';

  return (
    <div className="min-h-screen bg-[#0b0d12] text-slate-200 flex items-center justify-center p-4">
      {(loading || resending) && (
        <div className="fixed inset-0 z-50 bg-[#0b0d12]/80 backdrop-blur-md flex flex-col items-center justify-center gap-4 select-none">
          <div className="relative flex items-center justify-center">
            <div className="absolute w-32 h-32 rounded-full bg-indigo-500/15 blur-2xl animate-pulse" />
            <div className="absolute w-24 h-24 rounded-full bg-emerald-500/15 blur-xl animate-pulse" />
            <BrandLogo size={84} animated />
          </div>
          <div className="text-center space-y-1">
            <p className="text-sm font-medium text-white">
              {resending ? 'Yeni kod gönderiliyor...' : loadingLabel}
            </p>
            <p className="text-[11px] text-slate-400">Lütfen birkaç saniye bekle</p>
          </div>
        </div>
      )}

      <div className="w-full max-w-md bg-[#12151c] border border-white/[0.08] rounded-3xl p-7 md:p-8 shadow-2xl">
        {onBackToLanding && (
          <button
            type="button"
            onClick={onBackToLanding}
            className="mb-4 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ana sayfaya dön</span>
          </button>
        )}

        <div className="flex items-center gap-3 mb-6">
          <BrandLogo size={42} />
          <div>
            <h1 className="text-xl font-bold text-white">Lumen</h1>
            <p className="text-xs text-slate-400">Canlı Ortak Çalışma & Soru Düellosu</p>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{infoMsg}</span>
          </div>
        )}

        {/* E-POSTA DOĞRULAMA EKRANI (KAYIT ADIM 2/2) */}
        {authMode === 'verify' && (
          <form onSubmit={handleVerifyEmail} className="space-y-4">
            <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400 bg-[#0b0d12] border border-white/[0.06] rounded-xl p-2.5">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400">
                <Check className="w-3 h-3" />
              </span>
              <span className="text-slate-500 line-through">Bilgiler</span>
              <span className="h-px flex-1 bg-white/10" />
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">2</span>
              <span className="text-white">E-posta Doğrulama</span>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white">E-Postanı Doğrula</h2>
              <p className="text-xs text-slate-400 mt-1">
                <strong className="text-slate-200">{email}</strong> adresine gönderilen 6 haneli kodu gir. Mail kutunda göremezsen Spam/Gereksiz klasörünü kontrol et.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Doğrulama Kodu</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full bg-[#0b0d12] border border-white/10 focus:border-emerald-500 rounded-xl py-3 px-4 text-center text-xl font-mono tracking-[0.5em] text-white outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Doğrula ve Başla</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="text-xs text-slate-400 hover:text-white transition"
              >
                Bilgileri değiştir
              </button>
              <button
                type="button"
                onClick={handleResendCode}
                disabled={resending}
                className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                <span>Kodu yeniden gönder</span>
              </button>
            </div>
          </form>
        )}

        {/* ŞİFREMİ UNUTTUM (1/3) */}
        {authMode === 'forgot' && (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Giriş ekranına dön</span>
            </button>

            <div>
              <h2 className="text-lg font-bold text-white">Şifre Sıfırlama</h2>
              <p className="text-xs text-slate-400 mt-1">
                Kayıtlı e-posta adresini gir, 6 haneli doğrulama kodunu gönderelim.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">E-posta Adresi</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@gmail.com"
                  className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Sıfırlama Kodu Gönder</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* ŞİFREMİ UNUTTUM (2/3) */}
        {authMode === 'verify_reset' && (
          <form onSubmit={handleVerifyResetCode} className="space-y-4">
            <button
              type="button"
              onClick={() => switchMode('forgot')}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Geri dön</span>
            </button>

            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 mb-1">Adım 1 / 2</div>
              <h2 className="text-lg font-bold text-white">Kodu Doğrula</h2>
              <p className="text-xs text-slate-400 mt-1">
                <strong className="text-slate-200">{email}</strong> adresine gönderilen 6 haneli kodu gir. Kod onaylandığında yeni şifreni belirleyebileceksin.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">6 Haneli Kod</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-3 px-4 text-center text-xl font-mono tracking-[0.5em] text-white outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Kodu Doğrula</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResendResetCode}
              disabled={resending}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-indigo-300 py-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              <span>Kodu yeniden gönder</span>
            </button>
          </form>
        )}

        {/* ŞİFREMİ UNUTTUM (3/3) */}
        {authMode === 'reset' && (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <button
              type="button"
              onClick={() => switchMode('verify_reset')}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kod ekranına dön</span>
            </button>

            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 mb-1">Adım 2 / 2</div>
              <h2 className="text-lg font-bold text-white">Yeni Şifre Belirle</h2>
              <p className="text-xs text-slate-400 mt-1">
                Kodun doğrulandı. Hesabın için yeni bir şifre belirle ve onayla.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Yeni Şifre</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="En az 6 karakter"
                  className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-2.5 pl-10 pr-10 text-sm text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {newPassword.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((bar) => (
                      <div
                        key={bar}
                        className={`h-1 rounded-full ${bar <= pwdScore ? strength.color : 'bg-slate-800'}`}
                      />
                    ))}
                  </div>
                  <div className="text-right text-[11px] font-medium text-slate-400">{strength.label}</div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Yeni Şifre Tekrarı</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Yeni şifreni tekrar gir"
                  className={`w-full bg-[#0b0d12] border rounded-xl py-2.5 pl-10 pr-10 text-sm text-white outline-none ${
                    confirmPassword.length > 0 && confirmPassword !== newPassword
                      ? 'border-rose-500/70 focus:border-rose-500'
                      : 'border-white/10 focus:border-indigo-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPassword.length > 0 && confirmPassword !== newPassword && (
                <p className="text-[11px] text-rose-400 mt-1">Şifreler eşleşmiyor.</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || newPassword.length < 6 || newPassword !== confirmPassword}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Şifreyi Güncelle</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* GİRİŞ / KAYIT */}
        {(authMode === 'login' || authMode === 'register') && (
          <>
            <div className="grid grid-cols-2 bg-[#0b0d12] p-1 rounded-xl border border-white/[0.07] mb-5">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 text-xs font-semibold rounded-lg transition ${
                  authMode === 'login' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Giriş Yap
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 text-xs font-semibold rounded-lg transition ${
                  authMode === 'register' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Kayıt Ol
              </button>
            </div>

            {authMode === 'register' && (
              <div className="mb-4 flex items-center gap-2 text-[11px] font-medium text-slate-400 bg-[#0b0d12] border border-white/[0.06] rounded-xl p-2.5">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">1</span>
                <span className="text-white">Hesap Bilgileri</span>
                <span className="h-px flex-1 bg-white/10" />
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-800 text-slate-400 text-[10px] font-bold">2</span>
                <span>E-posta Doğrulama</span>
              </div>
            )}

            <form onSubmit={handleLoginOrRegister} className="space-y-4">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Adın veya Takma Adın</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Örn: Mesutcan"
                      className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white outline-none transition"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">Düello ve çalışma odalarında arkadaşların seni bu isimle görecek.</p>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">E-posta Adresi</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ornek@gmail.com"
                    className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white outline-none transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-400">Şifre</label>
                  {authMode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-[11px] text-indigo-400 hover:text-indigo-300"
                    >
                      Şifremi Unuttum?
                    </button>
                  )}
                </div>

                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={authMode === 'register' ? 'En az 6 karakter oluştur' : '••••••••'}
                    className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-2.5 pl-10 pr-10 text-sm text-white outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {authMode === 'register' && (
                  <div className="mt-2.5 space-y-2">
                    {password.length > 0 && (
                      <div className="flex items-center gap-2">
                        <div className="grid grid-cols-4 gap-1.5 flex-1">
                          {[1, 2, 3, 4].map((bar) => (
                            <div
                              key={bar}
                              className={`h-1.5 rounded-full transition-all duration-300 ${
                                bar <= pwdScore ? strength.color : 'bg-slate-800'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] font-semibold text-slate-300 shrink-0">{strength.label}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-1.5 bg-[#0b0d12]/70 border border-white/[0.05] rounded-xl p-2.5 text-[11px]">
                      {[
                        { ok: pwdChecks.length, text: 'En az 6 karakter' },
                        { ok: pwdChecks.upper, text: 'Büyük harf (A-Z)' },
                        { ok: pwdChecks.number, text: 'En az 1 rakam (0-9)' },
                        { ok: pwdChecks.symbol, text: 'Özel karakter (!@#)' }
                      ].map((rule) => (
                        <div
                          key={rule.text}
                          className={`flex items-center gap-1.5 ${rule.ok ? 'text-emerald-400' : 'text-slate-500'}`}
                        >
                          <Check className={`w-3 h-3 shrink-0 ${rule.ok ? 'opacity-100' : 'opacity-30'}`} />
                          <span>{rule.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {authMode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5">Şifre Tekrarı</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        value={confirmRegisterPassword}
                        onChange={(e) => setConfirmRegisterPassword(e.target.value)}
                        placeholder="Şifreni tekrar gir"
                        className={`w-full bg-[#0b0d12] border rounded-xl py-2.5 pl-10 pr-10 text-sm text-white outline-none transition ${
                          confirmRegisterPassword.length > 0 && confirmRegisterPassword !== password
                            ? 'border-rose-500/70 focus:border-rose-500'
                            : 'border-white/10 focus:border-indigo-500'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {confirmRegisterPassword.length > 0 && confirmRegisterPassword !== password && (
                      <p className="text-[11px] text-rose-400 mt-1">Şifreler eşleşmiyor.</p>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-indigo-500/[0.06] border border-indigo-500/20 flex items-start gap-2.5 text-[11px] text-slate-300">
                    <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <span>
                      Kaydını tamamlaman için e-posta adresine <strong className="text-white">6 haneli doğrulama kodu</strong> göndereceğiz.
                    </span>
                  </div>

                  <label className="flex items-start gap-2.5 cursor-pointer text-[11px] text-slate-400 select-none">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 accent-indigo-600 rounded"
                    />
                    <span>
                      Lumen kullanım koşullarını ve çalışma verilerimin hesabım için saklanmasını kabul ediyorum.
                    </span>
                  </label>
                </>
              )}

              <button
                type="submit"
                disabled={loading || (authMode === 'register' && (!acceptedTerms || password !== confirmRegisterPassword))}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition shadow-lg shadow-indigo-600/20 mt-2"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>{authMode === 'register' ? 'Doğrulama Kodu Gönder' : 'Çalışma Alanına Gir'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
EOFcd ~/Desktop/biz-calisiyoruz
cat << 'EOF' > src/components/AuthScreen.jsx
import React, { useState } from 'react';
import { apiRequest } from '../services/socket';
import BrandLogo from './ui/BrandLogo';
import {
  Mail, Lock, User, ArrowRight, KeyRound, CheckCircle2,
  ArrowLeft, ShieldCheck, AlertCircle, Loader2, RefreshCw,
  Eye, EyeOff, Check, Info
} from 'lucide-react';

export default function AuthScreen({ onAuthSuccess, initialMode = 'login', onBackToLanding }) {
  // 'login' | 'register' | 'verify' | 'forgot' | 'verify_reset' | 'reset'
  const [authMode, setAuthMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmRegisterPassword, setConfirmRegisterPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const activePwd = authMode === 'reset' ? newPassword : password;
  const pwdChecks = {
    length: activePwd.length >= 6,
    upper: /[A-Z]/.test(activePwd),
    number: /[0-9]/.test(activePwd),
    symbol: /[^A-Za-z0-9]/.test(activePwd)
  };
  const pwdScore = Object.values(pwdChecks).filter(Boolean).length;
  const strengthLevels = [
    { label: 'Çok Zayıf', color: 'bg-rose-500' },
    { label: 'Zayıf', color: 'bg-rose-500' },
    { label: 'Orta', color: 'bg-amber-500' },
    { label: 'İyi', color: 'bg-sky-500' },
    { label: 'Çok Güçlü', color: 'bg-emerald-500' }
  ];
  const strength = strengthLevels[pwdScore];

  const clearAlerts = () => {
    setErrorMsg('');
    setInfoMsg('');
  };

  const switchMode = (mode) => {
    setAuthMode(mode);
    clearAlerts();
    setShowPassword(false);
    setShowConfirmPassword(false);
    if (mode === 'login' || mode === 'register' || mode === 'forgot') {
      setCode('');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  const handleLoginOrRegister = async (e) => {
    e.preventDefault();
    clearAlerts();

    if (authMode === 'register') {
      if (name.trim().length < 2) {
        setErrorMsg('Lütfen en az 2 karakterli bir ad veya takma ad gir.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Şifren en az 6 karakter olmalı.');
        return;
      }
      if (password !== confirmRegisterPassword) {
        setErrorMsg('Girdiğin şifreler birbiriyle eşleşmiyor.');
        return;
      }
      if (!acceptedTerms) {
        setErrorMsg('Devam etmek için kullanım koşullarını onaylamalısın.');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload = authMode === 'register'
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (data.requiresVerification) {
        setEmail(data.email || email);
        setInfoMsg(data.message || 'Doğrulama kodu e-posta adresine gönderildi.');
        setAuthMode('verify');
        return;
      }

      localStorage.setItem('bc_token', data.token);
      localStorage.setItem('bc_user', JSON.stringify(data.user));
      onAuthSuccess({ user: data.user, isNewUser: authMode === 'register' });
    } catch (err) {
      if (err.message && err.message.toLowerCase().includes('doğrulamalısın')) {
        setInfoMsg('E-posta adresin henüz doğrulanmamış. Kodu girerek tamamlayabilirsin.');
        setAuthMode('verify');
      } else {
        setErrorMsg(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    clearAlerts();
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email, code })
      });
      localStorage.setItem('bc_token', data.token);
      localStorage.setItem('bc_user', JSON.stringify(data.user));
      onAuthSuccess({ user: data.user, isNewUser: true });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    clearAlerts();
    setResending(true);
    try {
      const data = await apiRequest('/api/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      setInfoMsg(data.message || 'Yeni doğrulama kodu gönderildi.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setResending(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    clearAlerts();
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      setInfoMsg(data.message || 'Şifre sıfırlama kodu gönderildi.');
      setCode('');
      setAuthMode('verify_reset');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendResetCode = async () => {
    clearAlerts();
    setResending(true);
    try {
      const data = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      setInfoMsg(data.message || 'Yeni sıfırlama kodu gönderildi.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setResending(false);
    }
  };

  const handleVerifyResetCode = async (e) => {
    e.preventDefault();
    clearAlerts();
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/verify-reset-code', {
        method: 'POST',
        body: JSON.stringify({ email, code })
      });
      setInfoMsg(data.message || 'Kod doğrulandı. Şimdi yeni şifreni belirleyebilirsin.');
      setNewPassword('');
      setConfirmPassword('');
      setAuthMode('reset');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    clearAlerts();

    if (newPassword.length < 6) {
      setErrorMsg('Yeni şifre en az 6 karakter olmalı.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Girdiğin şifreler birbiriyle eşleşmiyor.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, code, newPassword })
      });
      setInfoMsg(data.message || 'Şifren güncellendi. Giriş yapabilirsin.');
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setCode('');
      setAuthMode('login');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadingLabel = {
    login: 'Giriş yapılıyor...',
    register: 'Doğrulama kodu gönderiliyor...',
    verify: 'E-posta doğrulanıyor...',
    forgot: 'Sıfırlama kodu gönderiliyor...',
    verify_reset: 'Kod doğrulanıyor...',
    reset: 'Şifren güncelleniyor...'
  }[authMode] || 'Yükleniyor...';

  return (
    <div className="min-h-screen bg-[#0b0d12] text-slate-200 flex items-center justify-center p-4">
      {(loading || resending) && (
        <div className="fixed inset-0 z-50 bg-[#0b0d12]/80 backdrop-blur-md flex flex-col items-center justify-center gap-4 select-none">
          <div className="relative flex items-center justify-center">
            <div className="absolute w-32 h-32 rounded-full bg-indigo-500/15 blur-2xl animate-pulse" />
            <div className="absolute w-24 h-24 rounded-full bg-emerald-500/15 blur-xl animate-pulse" />
            <BrandLogo size={84} animated />
          </div>
          <div className="text-center space-y-1">
            <p className="text-sm font-medium text-white">
              {resending ? 'Yeni kod gönderiliyor...' : loadingLabel}
            </p>
            <p className="text-[11px] text-slate-400">Lütfen birkaç saniye bekle</p>
          </div>
        </div>
      )}

      <div className="w-full max-w-md bg-[#12151c] border border-white/[0.08] rounded-3xl p-7 md:p-8 shadow-2xl">
        {onBackToLanding && (
          <button
            type="button"
            onClick={onBackToLanding}
            className="mb-4 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ana sayfaya dön</span>
          </button>
        )}

        <div className="flex items-center gap-3 mb-6">
          <BrandLogo size={42} />
          <div>
            <h1 className="text-xl font-bold text-white">Lumen</h1>
            <p className="text-xs text-slate-400">Canlı Ortak Çalışma & Soru Düellosu</p>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{infoMsg}</span>
          </div>
        )}

        {/* E-POSTA DOĞRULAMA EKRANI (KAYIT ADIM 2/2) */}
        {authMode === 'verify' && (
          <form onSubmit={handleVerifyEmail} className="space-y-4">
            <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400 bg-[#0b0d12] border border-white/[0.06] rounded-xl p-2.5">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400">
                <Check className="w-3 h-3" />
              </span>
              <span className="text-slate-500 line-through">Bilgiler</span>
              <span className="h-px flex-1 bg-white/10" />
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">2</span>
              <span className="text-white">E-posta Doğrulama</span>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white">E-Postanı Doğrula</h2>
              <p className="text-xs text-slate-400 mt-1">
                <strong className="text-slate-200">{email}</strong> adresine gönderilen 6 haneli kodu gir. Mail kutunda göremezsen Spam/Gereksiz klasörünü kontrol et.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Doğrulama Kodu</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full bg-[#0b0d12] border border-white/10 focus:border-emerald-500 rounded-xl py-3 px-4 text-center text-xl font-mono tracking-[0.5em] text-white outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Doğrula ve Başla</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="text-xs text-slate-400 hover:text-white transition"
              >
                Bilgileri değiştir
              </button>
              <button
                type="button"
                onClick={handleResendCode}
                disabled={resending}
                className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                <span>Kodu yeniden gönder</span>
              </button>
            </div>
          </form>
        )}

        {/* ŞİFREMİ UNUTTUM (1/3) */}
        {authMode === 'forgot' && (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Giriş ekranına dön</span>
            </button>

            <div>
              <h2 className="text-lg font-bold text-white">Şifre Sıfırlama</h2>
              <p className="text-xs text-slate-400 mt-1">
                Kayıtlı e-posta adresini gir, 6 haneli doğrulama kodunu gönderelim.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">E-posta Adresi</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@gmail.com"
                  className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Sıfırlama Kodu Gönder</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* ŞİFREMİ UNUTTUM (2/3) */}
        {authMode === 'verify_reset' && (
          <form onSubmit={handleVerifyResetCode} className="space-y-4">
            <button
              type="button"
              onClick={() => switchMode('forgot')}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Geri dön</span>
            </button>

            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 mb-1">Adım 1 / 2</div>
              <h2 className="text-lg font-bold text-white">Kodu Doğrula</h2>
              <p className="text-xs text-slate-400 mt-1">
                <strong className="text-slate-200">{email}</strong> adresine gönderilen 6 haneli kodu gir. Kod onaylandığında yeni şifreni belirleyebileceksin.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">6 Haneli Kod</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-3 px-4 text-center text-xl font-mono tracking-[0.5em] text-white outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Kodu Doğrula</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResendResetCode}
              disabled={resending}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-indigo-300 py-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              <span>Kodu yeniden gönder</span>
            </button>
          </form>
        )}

        {/* ŞİFREMİ UNUTTUM (3/3) */}
        {authMode === 'reset' && (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <button
              type="button"
              onClick={() => switchMode('verify_reset')}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kod ekranına dön</span>
            </button>

            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 mb-1">Adım 2 / 2</div>
              <h2 className="text-lg font-bold text-white">Yeni Şifre Belirle</h2>
              <p className="text-xs text-slate-400 mt-1">
                Kodun doğrulandı. Hesabın için yeni bir şifre belirle ve onayla.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Yeni Şifre</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="En az 6 karakter"
                  className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-2.5 pl-10 pr-10 text-sm text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {newPassword.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((bar) => (
                      <div
                        key={bar}
                        className={`h-1 rounded-full ${bar <= pwdScore ? strength.color : 'bg-slate-800'}`}
                      />
                    ))}
                  </div>
                  <div className="text-right text-[11px] font-medium text-slate-400">{strength.label}</div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Yeni Şifre Tekrarı</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Yeni şifreni tekrar gir"
                  className={`w-full bg-[#0b0d12] border rounded-xl py-2.5 pl-10 pr-10 text-sm text-white outline-none ${
                    confirmPassword.length > 0 && confirmPassword !== newPassword
                      ? 'border-rose-500/70 focus:border-rose-500'
                      : 'border-white/10 focus:border-indigo-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPassword.length > 0 && confirmPassword !== newPassword && (
                <p className="text-[11px] text-rose-400 mt-1">Şifreler eşleşmiyor.</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || newPassword.length < 6 || newPassword !== confirmPassword}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Şifreyi Güncelle</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* GİRİŞ / KAYIT */}
        {(authMode === 'login' || authMode === 'register') && (
          <>
            <div className="grid grid-cols-2 bg-[#0b0d12] p-1 rounded-xl border border-white/[0.07] mb-5">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 text-xs font-semibold rounded-lg transition ${
                  authMode === 'login' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Giriş Yap
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 text-xs font-semibold rounded-lg transition ${
                  authMode === 'register' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Kayıt Ol
              </button>
            </div>

            {authMode === 'register' && (
              <div className="mb-4 flex items-center gap-2 text-[11px] font-medium text-slate-400 bg-[#0b0d12] border border-white/[0.06] rounded-xl p-2.5">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">1</span>
                <span className="text-white">Hesap Bilgileri</span>
                <span className="h-px flex-1 bg-white/10" />
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-800 text-slate-400 text-[10px] font-bold">2</span>
                <span>E-posta Doğrulama</span>
              </div>
            )}

            <form onSubmit={handleLoginOrRegister} className="space-y-4">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Adın veya Takma Adın</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Örn: Mesutcan"
                      className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white outline-none transition"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">Düello ve çalışma odalarında arkadaşların seni bu isimle görecek.</p>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">E-posta Adresi</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ornek@gmail.com"
                    className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white outline-none transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-400">Şifre</label>
                  {authMode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-[11px] text-indigo-400 hover:text-indigo-300"
                    >
                      Şifremi Unuttum?
                    </button>
                  )}
                </div>

                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={authMode === 'register' ? 'En az 6 karakter oluştur' : '••••••••'}
                    className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-2.5 pl-10 pr-10 text-sm text-white outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {authMode === 'register' && (
                  <div className="mt-2.5 space-y-2">
                    {password.length > 0 && (
                      <div className="flex items-center gap-2">
                        <div className="grid grid-cols-4 gap-1.5 flex-1">
                          {[1, 2, 3, 4].map((bar) => (
                            <div
                              key={bar}
                              className={`h-1.5 rounded-full transition-all duration-300 ${
                                bar <= pwdScore ? strength.color : 'bg-slate-800'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] font-semibold text-slate-300 shrink-0">{strength.label}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-1.5 bg-[#0b0d12]/70 border border-white/[0.05] rounded-xl p-2.5 text-[11px]">
                      {[
                        { ok: pwdChecks.length, text: 'En az 6 karakter' },
                        { ok: pwdChecks.upper, text: 'Büyük harf (A-Z)' },
                        { ok: pwdChecks.number, text: 'En az 1 rakam (0-9)' },
                        { ok: pwdChecks.symbol, text: 'Özel karakter (!@#)' }
                      ].map((rule) => (
                        <div
                          key={rule.text}
                          className={`flex items-center gap-1.5 ${rule.ok ? 'text-emerald-400' : 'text-slate-500'}`}
                        >
                          <Check className={`w-3 h-3 shrink-0 ${rule.ok ? 'opacity-100' : 'opacity-30'}`} />
                          <span>{rule.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {authMode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5">Şifre Tekrarı</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        value={confirmRegisterPassword}
                        onChange={(e) => setConfirmRegisterPassword(e.target.value)}
                        placeholder="Şifreni tekrar gir"
                        className={`w-full bg-[#0b0d12] border rounded-xl py-2.5 pl-10 pr-10 text-sm text-white outline-none transition ${
                          confirmRegisterPassword.length > 0 && confirmRegisterPassword !== password
                            ? 'border-rose-500/70 focus:border-rose-500'
                            : 'border-white/10 focus:border-indigo-500'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {confirmRegisterPassword.length > 0 && confirmRegisterPassword !== password && (
                      <p className="text-[11px] text-rose-400 mt-1">Şifreler eşleşmiyor.</p>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-indigo-500/[0.06] border border-indigo-500/20 flex items-start gap-2.5 text-[11px] text-slate-300">
                    <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <span>
                      Kaydını tamamlaman için e-posta adresine <strong className="text-white">6 haneli doğrulama kodu</strong> göndereceğiz.
                    </span>
                  </div>

                  <label className="flex items-start gap-2.5 cursor-pointer text-[11px] text-slate-400 select-none">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 accent-indigo-600 rounded"
                    />
                    <span>
                      Lumen kullanım koşullarını ve çalışma verilerimin hesabım için saklanmasını kabul ediyorum.
                    </span>
                  </label>
                </>
              )}

              <button
                type="submit"
                disabled={loading || (authMode === 'register' && (!acceptedTerms || password !== confirmRegisterPassword))}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition shadow-lg shadow-indigo-600/20 mt-2"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>{authMode === 'register' ? 'Doğrulama Kodu Gönder' : 'Çalışma Alanına Gir'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
