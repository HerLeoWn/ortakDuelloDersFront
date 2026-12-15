/**
 * DOSYA: src/components/FriendManager.jsx
 * AMAÇ: Kullanıcının kendi davet kodunu kopyalamasını, arkadaşının davet kodunu girerek
 *       veritabanında karşılıklı arkadaşlık kurmasını ve çevrimiçi durumunu gösterir.
 */

import React, { useState } from 'react';
import { apiRequest } from '../services/socket';
import { UserPlus, Copy, Check, Users, CircleDot, AlertCircle, Loader2 } from 'lucide-react';

export default function FriendManager({ currentUser, friends, onlineUserIds, onFriendAdded }) {
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const myInviteCode = currentUser.invite_code || 'KOD-YOK';

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(myInviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddFriend = async (e) => {
    e.preventDefault();
    if (!inviteCodeInput.trim()) return;
    setLoading(true);
    setFeedback({ type: '', text: '' });

    try {
      const data = await apiRequest('/api/friends/add', {
        method: 'POST',
        body: JSON.stringify({
          userId: currentUser.id,
          inviteCode: inviteCodeInput.trim()
        })
      });
      onFriendAdded(data.friend);
      setInviteCodeInput('');
      setFeedback({ type: 'success', text: `${data.friend.name} arkadaş listene eklendi!` });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-white">Çalışma Arkadaşların</h2>
            <p className="text-xs text-slate-400 mt-1">
              Kendi kodunu eşine gönder veya onun davet kodunu aşağıya girerek eşleşin.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 border border-indigo-500/40 px-4 py-2.5 rounded-xl text-xs font-mono text-indigo-300 transition self-start sm:self-auto"
          >
            <span>Kodun: <strong>{myInviteCode}</strong></span>
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>

        {feedback.text && (
          <div className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}>
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        <form onSubmit={handleAddFriend} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={inviteCodeInput}
            onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
            placeholder="Arkadaşının davet kodunu gir (Örn: MESU-4821)..."
            className="flex-1 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white font-mono outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            <span>Kod ile Ekle</span>
          </button>
        </form>
      </div>

      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white mb-2">
          <Users className="w-4 h-4 text-indigo-400" />
          <span>Kayıtlı Arkadaşların ({friends.length})</span>
        </div>

        {friends.length === 0 ? (
          <div className="text-xs text-slate-500 py-6 text-center bg-slate-900/40 rounded-2xl border border-slate-800/60">
            Henüz ekli arkadaşın yok. Yukarıdaki kod alanından eşini veya arkadaşını ekleyebilirsin.
          </div>
        ) : (
          friends.map((f) => {
            const isOnline = onlineUserIds.includes(String(f.id));
            return (
              <div
                key={f.id}
                className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/80 border border-slate-800"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 font-bold flex items-center justify-center overflow-hidden">
                    {f.avatar_url ? (
                      <img src={f.avatar_url} alt={f.name} className="w-full h-full object-cover" />
                    ) : (
                      f.name[0]
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{f.name}</div>
                    <div className="text-xs text-slate-400">
                      {f.exam} {f.track && `• ${f.track}`}
                    </div>
                  </div>
                </div>

                <span className={`inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full ${
                  isOnline
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-slate-400 bg-slate-800'
                }`}>
                  <CircleDot className="w-3 h-3" />
                  <span>{isOnline ? 'Çevrimiçi' : 'Çevrimdışı'}</span>
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}