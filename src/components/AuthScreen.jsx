import React, { useState } from 'react';
import { apiRequest } from '../services/socket';
import BrandLogo from './ui/BrandLogo';
import {
  Mail, Lock, User, ArrowRight, KeyRound, CheckCircle2,
  ArrowLeft, ShieldCheck, AlertCircle, Loader2, RefreshCw
} from 'lucide-react';

export default function AuthScreen({ onAuthSuccess }) {
  // 'login' | 'register' | 'verify' | 'forgot' | 'reset'
  const [authMode, setAuthMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: '', color: 'bg-slate-800' };
    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 8 && /[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    const levels = [
      { score: 1, label: 'Zayıf', color: 'bg-rose-500' },
      { score: 2, label: 'Orta', color: 'bg-amber-500' },
      { score: 3, label: 'İyi', color: 'bg-sky-500' },
      { score: 4, label: 'Çok Güçlü', color: 'bg-emerald-500' }
    ];
    return levels[Math.max(0, score - 1)] || levels[0];
  };

  const strength = getPasswordStrength(authMode === 'reset' ? newPassword : password);

  const clearAlerts = () => {
    setErrorMsg('');
    setInfoMsg('');
  };

  const switchMode = (mode) => {
    setAuthMode(mode);
    clearAlerts();
    setCode('');
  };

  const handleLoginOrRegister = async (e) => {
    e.preventDefault();
    clearAlerts();
    setLoading(true);
    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload = authMode === 'register' ? { name, email, password } : { email, password };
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
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, code, newPassword })
      });
      setInfoMsg(data.message || 'Şifren güncellendi. Giriş yapabilirsin.');
      setPassword('');
      setNewPassword('');
      setCode('');
      setAuthMode('login');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0d12] text-slate-200 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#12151c] border border-white/[0.08] rounded-3xl p-7 md:p-8 shadow-2xl">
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

        {/* E-POSTA DOĞRULAMA EKRANI */}
        {authMode === 'verify' && (
          <form onSubmit={handleVerifyEmail} className="space-y-4">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Giriş ekranına dön</span>
            </button>

            <div>
              <h2 className="text-lg font-bold text-white">E-Postanı Doğrula</h2>
              <p className="text-xs text-slate-400 mt-1">
                <strong className="text-slate-200">{email}</strong> adresine gönderilen 6 haneli kodu gir.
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

            <button
              type="button"
              onClick={handleResendCode}
              disabled={resending}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-indigo-300 py-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              <span>Kodu yeniden gönder</span>
            </button>
          </form>
        )}

        {/* ŞİFREMİ UNUTTUM (KOD İSTEME) */}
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
                Kayıtlı e-posta adresini gir, 6 haneli sıfırlama kodunu gönderelim.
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

        {/* YENİ ŞİFRE BELİRLEME */}
        {authMode === 'reset' && (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <button
              type="button"
              onClick={() => switchMode('forgot')}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Geri dön</span>
            </button>

            <div>
              <h2 className="text-lg font-bold text-white">Yeni Şifre Belirle</h2>
              <p className="text-xs text-slate-400 mt-1">
                <strong className="text-slate-200">{email}</strong> adresine gelen kodu ve yeni şifreni gir.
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
                className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-2.5 px-4 text-center text-lg font-mono tracking-[0.4em] text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Yeni Şifre</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="En az 6 karakter"
                  className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white outline-none"
                />
              </div>
              {newPassword.length > 0 && (
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((bar) => (
                    <div
                      key={bar}
                      className={`h-1 rounded-full ${bar <= strength.score ? strength.color : 'bg-slate-800'}`}
                    />
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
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
            <div className="grid grid-cols-2 bg-[#0b0d12] p-1 rounded-xl border border-white/[0.07] mb-6">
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
                      placeholder="Adın Soyadın"
                      className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white outline-none transition"
                    />
                  </div>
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
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#0b0d12] border border-white/10 focus:border-indigo-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white outline-none transition"
                  />
                </div>

                {authMode === 'register' && password.length > 0 && (
                  <div className="mt-2.5 space-y-1.5">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((bar) => (
                        <div
                          key={bar}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            bar <= strength.score ? strength.color : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" />
                        Büyük harf, rakam ve sembol ekle
                      </span>
                      <span className="font-semibold text-slate-300">{strength.label}</span>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition shadow-lg shadow-indigo-600/20 mt-2"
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
