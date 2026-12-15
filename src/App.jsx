/**
 * DOSYA: src/App.jsx
 * AMAÇ: Kullanıcı oturumunu, Railway PostgreSQL profil/roadmap güncellemelerini,
 *       arkadaş listesini ve gerçek zamanlı Socket.io davet bildirimlerini yönetir.
 */

import React, { useState, useEffect } from 'react';
import { socket, apiRequest } from './services/socket';
import AuthScreen from './components/AuthScreen';
import ExamOnboarding from './components/ExamOnboarding';
import RoadmapView from './components/RoadmapView';
import UserProfile from './components/UserProfile';
import FriendManager from './components/FriendManager';
import CoStudyArena from './components/arena/CoStudyArena';
import { FUNNY_TITLES } from './data/roadmaps';
import {
  BookOpen, Swords, UserCircle, Users, Flame, LogOut, BellRing
} from 'lucide-react';

export default function App() {
  const [flowStep, setFlowStep] = useState('auth'); // 'auth' | 'onboarding' | 'app'
  const [activeTab, setActiveTab] = useState('roadmap');
  const [currentUser, setCurrentUser] = useState(null);
  const [friends, setFriends] = useState([]);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [incomingInvite, setIncomingInvite] = useState(null);

  // Sayfa açıldığında kayıtlı oturumu geri yükle
  useEffect(() => {
    const savedUser = localStorage.getItem('bc_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      setCurrentUser(parsed);
      setFlowStep(parsed.roadmap && parsed.roadmap.length > 0 ? 'app' : 'onboarding');
    }
  }, []);

  // Kullanıcı giriş yaptığında Socket.io bağlantısını aç ve arkadaşları çek
  useEffect(() => {
    if (!currentUser?.id) return;

    socket.connect();
    socket.emit('register_online', { userId: currentUser.id, userName: currentUser.name });

    socket.on('online_users_update', (ids) => setOnlineUserIds(ids));
    socket.on('receive_arena_invite', (inviteData) => setIncomingInvite(inviteData));

    apiRequest(`/api/friends/${currentUser.id}`)
      .then((res) => setFriends(res.friends || []))
      .catch(console.error);

    return () => {
      socket.off('online_users_update');
      socket.off('receive_arena_invite');
      socket.disconnect();
    };
  }, [currentUser?.id]);

  // Veritabanına profil/roadmap kaydetme yardımcısı
  const syncProfileToDB = async (updatedFields) => {
    const merged = { ...currentUser, ...updatedFields };
    setCurrentUser(merged);
    localStorage.setItem('bc_user', JSON.stringify(merged));

    try {
      await apiRequest(`/api/auth/profile/${currentUser.id}`, {
        method: 'PUT',
        body: JSON.stringify(updatedFields)
      });
    } catch (err) {
      console.error('Profil DB senkronizasyon hatası:', err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('bc_token');
    localStorage.removeItem('bc_user');
    socket.disconnect();
    setCurrentUser(null);
    setFlowStep('auth');
  };

  if (flowStep === 'auth' || !currentUser) {
    return (
      <AuthScreen
        onAuthSuccess={({ user, isNewUser }) => {
          setCurrentUser(user);
          if (isNewUser || !user.roadmap || user.roadmap.length === 0) {
            setFlowStep('onboarding');
          } else {
            setFlowStep('app');
          }
        }}
      />
    );
  }

  if (flowStep === 'onboarding') {
    return (
      <ExamOnboarding
        userName={currentUser.name}
        onComplete={async ({ exam, track, roadmap }) => {
          await syncProfileToDB({ exam, track, roadmap });
          setFlowStep('app');
          setActiveTab('roadmap');
        }}
      />
    );
  }

  const handleToggleTopic = async (courseId, topicId) => {
    const updatedRoadmap = (currentUser.roadmap || []).map((course) => {
      if (course.id !== courseId) return course;
      return {
        ...course,
        topics: course.topics.map((t) => {
          if (t.id !== topicId) return t;
          const next = t.status === 'todo' ? 'studying' : t.status === 'studying' ? 'done' : 'todo';
          return { ...t, status: next };
        })
      };
    });
    await syncProfileToDB({ roadmap: updatedRoadmap });
  };

  const activeTitle = currentUser.funny_title || FUNNY_TITLES[0];

  return (
    <div className="min-h-screen bg-[#0f1115] text-slate-200 flex flex-col md:flex-row">
      {/* Masaüstü Sol Menü */}
      <aside className="hidden md:flex md:w-64 md:flex-col bg-[#161920] border-r border-slate-800/80 p-5 justify-between">
        <div>
          <div className="flex items-center gap-3 mb-8 px-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-rose-500 flex items-center justify-center font-bold text-white shadow-lg">
              &
            </div>
            <div>
              <h1 className="font-bold text-base text-white">Biz Çalışıyoruz</h1>
              <p className="text-[11px] text-slate-400">
                {currentUser.exam} {currentUser.track && `• ${currentUser.track}`}
              </p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {[
              { id: 'arena', label: 'Ortak Ders & Düello', Icon: Swords, badge: !!incomingInvite },
              { id: 'roadmap', label: 'Kişisel Roadmap', Icon: BookOpen },
              { id: 'friends', label: 'Arkadaşlarım', Icon: Users },
              { id: 'profile', label: 'Profilim & Modum', Icon: UserCircle },
            ].map(({ id, label, Icon, badge }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  activeTab === id
                    ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/20'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </span>
                {badge && <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />}
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-3">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5">
            <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs mb-1">
              <Flame className="w-4 h-4" />
              <span>Kod: {currentUser.invite_code}</span>
            </div>
            <p className="text-[11px] text-slate-400">{activeTitle.label}</p>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 text-xs text-slate-500 hover:text-slate-300 py-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Çıkış Yap</span>
          </button>
        </div>
      </aside>

      {/* Ana İçerik */}
      <main className="flex-1 flex flex-col pb-20 md:pb-8">
        <header className="h-16 border-b border-slate-800/80 px-4 md:px-8 flex items-center justify-between bg-[#13161c]/80 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold text-white">{currentUser.name}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">
              {currentUser.exam} {currentUser.track}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {incomingInvite && activeTab !== 'arena' && (
              <button
                onClick={() => setActiveTab('arena')}
                className="flex items-center gap-1.5 text-xs font-semibold bg-rose-500 text-white px-3 py-1.5 rounded-xl animate-pulse"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>{incomingInvite.fromUser.name} Davet Etti!</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('profile')}
              className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 px-3 py-1.5 rounded-xl transition"
            >
              <span className="text-xs text-amber-300 hidden sm:inline">{activeTitle.label}</span>
              <div className="w-7 h-7 rounded-lg bg-indigo-600 overflow-hidden flex items-center justify-center text-xs font-bold text-white">
                {currentUser.avatar_url ? (
                  <img src={currentUser.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  currentUser.name[0]
                )}
              </div>
            </button>
          </div>
        </header>

        <div className="flex-1 p-4 md:p-8">
          {activeTab === 'arena' && (
            <CoStudyArena
              currentUser={currentUser}
              friends={friends}
              onlineUserIds={onlineUserIds}
              incomingInvite={incomingInvite}
              onClearInvite={() => setIncomingInvite(null)}
              onNavigateFriends={() => setActiveTab('friends')}
            />
          )}

          {activeTab === 'roadmap' && (
            <RoadmapView
              exam={currentUser.exam}
              track={currentUser.track}
              roadmap={currentUser.roadmap || []}
              onToggleTopic={handleToggleTopic}
              onChangeExam={() => setFlowStep('onboarding')}
            />
          )}

          {activeTab === 'friends' && (
            <FriendManager
              currentUser={currentUser}
              friends={friends}
              onlineUserIds={onlineUserIds}
              onFriendAdded={(newFriend) => setFriends((prev) => [...prev, newFriend])}
            />
          )}

          {activeTab === 'profile' && (
            <UserProfile
              profile={{
                name: currentUser.name,
                exam: currentUser.exam,
                track: currentUser.track,
                avatarUrl: currentUser.avatar_url,
                funnyTitle: activeTitle,
                motto: currentUser.motto
              }}
              onUpdateProfile={(updated) =>
                syncProfileToDB({
                  avatar_url: updated.avatarUrl,
                  funny_title: updated.funnyTitle,
                  motto: updated.motto
                })
              }
            />
          )}
        </div>
      </main>

      {/* Mobil Alt Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-[#161920]/95 backdrop-blur-md border-t border-slate-800 flex justify-around py-2.5 z-40">
        {[
          { id: 'arena', label: 'Düello', Icon: Swords },
          { id: 'roadmap', label: 'Roadmap', Icon: BookOpen },
          { id: 'friends', label: 'Arkadaşlar', Icon: Users },
          { id: 'profile', label: 'Profil', Icon: UserCircle },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex flex-col items-center gap-1 text-[11px] font-medium ${
              activeTab === id ? 'text-indigo-400' : 'text-slate-400'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}