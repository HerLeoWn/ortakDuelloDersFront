import React, { useState, useEffect, useCallback } from 'react';
import { socket, apiRequest } from './services/socket';
import AuthScreen from './components/AuthScreen';
import LandingPage from './components/LandingPage';
import ExamOnboarding from './components/ExamOnboarding';
import RoadmapView from './components/RoadmapView';
import UserProfile from './components/UserProfile';
import FriendManager from './components/FriendManager';
import NotesView from './components/NotesView';
import FocusRoom from './components/FocusRoom';
import MockExamsView from './components/MockExamsView';
import NetAnalyticsView from './components/NetAnalyticsView';
import StudyJourneyView from './components/journey/StudyJourneyView';
import LumenSplash from './components/LumenSplash';
import ErrorScreen from './components/ui/ErrorScreen';
import CoStudyArena from './components/arena/CoStudyArena';
import GroupClassroomView from './components/classroom/GroupClassroomView';
import { FUNNY_TITLES } from './data/roadmaps';
import { isSoundEnabled, setSoundEnabled, playNotifyChime } from './utils/sound';
import {
  BookOpen, Swords, GraduationCap, UserCircle, Users, Flame, LogOut, BellRing,
  BookmarkCheck, PanelLeftClose, PanelLeftOpen, Sparkles, X,
  Timer, FileBarChart2, Volume2, VolumeX, BarChart3, Compass
} from 'lucide-react';

export default function App() {
  const isDesktopApp = typeof navigator !== 'undefined' && navigator.userAgent.toLowerCase().includes('electron');
  const [showAuthScreen, setShowAuthScreen] = useState(isDesktopApp);
  const [authInitialMode, setAuthInitialMode] = useState('login');
  const [flowStep, setFlowStep] = useState('auth');
  const [activeTab, setActiveTab] = useState('roadmap');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [soundOn, setSoundOn] = useState(isSoundEnabled());
  const [currentUser, setCurrentUser] = useState(null);

    const [quickRoadmapSubject, setQuickRoadmapSubject] = useState(null);
  const [quickMockSubject, setQuickMockSubject] = useState(null);

  const handleOpenSubjectFromJourney = (subject) => {
    setQuickRoadmapSubject(subject);
    setActiveTab('roadmap');
  };

  const handleQuickMockFromJourney = (subject) => {
    setQuickMockSubject(subject);
    setActiveTab('mock_exams');
  };

  const [showSplash, setShowSplash] = useState(true);
  const [splashLeaving, setSplashLeaving] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setSplashLeaving(true), 1900);
    const t2 = setTimeout(() => setShowSplash(false), 2600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const handleSyncTopicFromJourney = (topicId, nextStatus) => {
    setCurrentUser((prev) => {
      if (!prev || !Array.isArray(prev.roadmap)) return prev;
      const nextRoadmap = prev.roadmap.map((course) => ({
        ...course,
        topics: (course.topics || []).map((t) =>
          t.id === topicId ? { ...t, status: nextStatus } : t
        )
      }));
      const updated = { ...prev, roadmap: nextRoadmap };
      if (typeof apiRequest === 'function' && prev.id) {
        apiRequest(`/api/users/${prev.id}/roadmap`, {
          method: 'PUT',
          body: JSON.stringify({ roadmap: nextRoadmap })
        }).catch(() => {});
      }
      return updated;
    });
  };

  const [friends, setFriends] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [incomingInvite, setIncomingInvite] = useState(null);
  const [incomingClassroomInvite, setIncomingClassroomInvite] = useState(null);
  const [activeClassroomRoomId, setActiveClassroomRoomId] = useState(null);
  const [recoveredRoom, setRecoveredRoom] = useState(null);
  const [toast, setToast] = useState(null);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
  };

  const showToast = useCallback((message) => {
    setToast(message);
    playNotifyChime();
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchFriendsData = useCallback((uid) => {
    if (!uid) return;
    apiRequest(`/api/friends/${uid}`)
      .then((res) => {
        setFriends(res.friends || []);
        setIncomingRequests(res.incomingRequests || []);
        setOutgoingRequests(res.outgoingRequests || []);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    const savedUser = localStorage.getItem('bc_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      setCurrentUser(parsed);
      setFlowStep(parsed.roadmap?.length > 0 ? 'app' : 'onboarding');
    }
  }, []);

  useEffect(() => {
    if (!currentUser?.id) return;
    socket.connect();
    socket.emit('register_online', { userId: currentUser.id, userName: currentUser.name });

    socket.on('online_users_update', (ids) => setOnlineUserIds(ids));
    socket.on('receive_arena_invite', (inviteData) => {
      setIncomingInvite(inviteData);
      playNotifyChime();
    });
    socket.on('rejoin_active_room', (room) => { setRecoveredRoom(room); setActiveTab('arena'); });
    socket.on('friend_request_received', ({ fromUser }) => {
      showToast(`${fromUser.name} sana arkadaşlık isteği gönderdi.`);
      fetchFriendsData(currentUser.id);
    });
    socket.on('classroom:invite_received', (inviteData) => {
      setIncomingClassroomInvite(inviteData);
      playNotifyChime();
      showToast(`${inviteData.hostName} saat ${inviteData.scheduledTime} için ${inviteData.subject} grup randevusu oluşturdu!`);
    });
    socket.on('classroom:invite_status_toast', ({ userName, accepted }) => {
      showToast(accepted ? `${userName} grup davetini onayladı!` : `${userName} grup davetini reddetti.`);
    });
    socket.on('friend_request_accepted', ({ friend }) => {
      showToast(`${friend.name} arkadaşlık isteğini kabul etti.`);
      fetchFriendsData(currentUser.id);
    });

    fetchFriendsData(currentUser.id);
  return () => {
      socket.off('online_users_update');
      socket.off('receive_arena_invite');
      socket.off('rejoin_active_room');
      socket.off('friend_request_received');
      socket.off('classroom:invite_received');
      socket.off('classroom:invite_status_toast');
      socket.off('friend_request_accepted');
      socket.disconnect();
    };
  }, [currentUser?.id, fetchFriendsData, showToast]);

  const syncProfileToDB = async (updatedFields) => {
    const merged = { ...currentUser, ...updatedFields };
    setCurrentUser(merged);
    localStorage.setItem('bc_user', JSON.stringify(merged));
    try {
      await apiRequest(`/api/auth/profile/${currentUser.id}`, { method: 'PUT', body: JSON.stringify(updatedFields) });
    } catch (err) { console.error(err); }
  };

  const handleLogout = () => {
    localStorage.removeItem('bc_token');
    localStorage.removeItem('bc_user');
    socket.disconnect();
    setCurrentUser(null);
    setFlowStep('auth');
  };

  if (flowStep === 'auth' || !currentUser) {
    if (!showAuthScreen && !isDesktopApp) {
      return (
        <LandingPage
          onOpenAuth={(mode = 'login') => {
            setAuthInitialMode(mode);
            setShowAuthScreen(true);
          }}
        />
      );
    }

    return (
      <AuthScreen
        initialMode={authInitialMode}
        onBackToLanding={!isDesktopApp ? () => setShowAuthScreen(false) : undefined}
        onAuthSuccess={({ user, isNewUser }) => {
          setCurrentUser(user);
          setFlowStep(isNewUser || !user.roadmap?.length ? 'onboarding' : 'app');
        }}
      />
    );
  }

  if (flowStep === 'onboarding') {
    return <ExamOnboarding userName={currentUser.name} onComplete={async ({ exam, track, roadmap }) => { await syncProfileToDB({ exam, track, roadmap }); setFlowStep('app'); setActiveTab('roadmap'); }} />;
  }

  const handleToggleTopic = async (cId, tId) => {
    const updated = (currentUser.roadmap || []).map((c) => c.id !== cId ? c : { ...c, topics: c.topics.map((t) => t.id !== tId ? t : { ...t, status: t.status === 'todo' ? 'studying' : t.status === 'studying' ? 'done' : 'todo' }) });
    await syncProfileToDB({ roadmap: updated });
  };
  const handleAddTopic = async (cId, title) => {
    const updated = (currentUser.roadmap || []).map((c) => c.id !== cId ? c : { ...c, topics: [...c.topics, { id: `custom-${Date.now()}`, title, status: 'todo' }] });
    await syncProfileToDB({ roadmap: updated });
  };
  const handleDeleteTopic = async (cId, tId) => {
    const updated = (currentUser.roadmap || []).map((c) => c.id !== cId ? c : { ...c, topics: c.topics.filter((t) => t.id !== tId) });
    await syncProfileToDB({ roadmap: updated });
  };

  const activeTitle = currentUser.funny_title || FUNNY_TITLES[0];
  const navItems = [
    { id: 'arena', label: 'Ortak Ders & Düello', shortLabel: 'Düello', Icon: Swords, badge: !!incomingInvite },
    { id: 'classroom', label: 'Grup Sınıfı', shortLabel: 'Sınıf', Icon: GraduationCap },
    { id: 'focus', label: 'Odaklanma (Pomodoro)', shortLabel: 'Odak', Icon: Timer },
    { id: 'mock_exams', label: 'Denemeler & Netler', shortLabel: 'Deneme', Icon: FileBarChart2 },
    { id: 'analytics', label: 'Net Analizi', shortLabel: 'Grafik', Icon: BarChart3 },
    { id: 'journey', label: 'Yolculuk', shortLabel: 'Yolculuk', Icon: Compass },
    { id: 'roadmap', label: 'Kişisel Roadmap', shortLabel: 'Roadmap', Icon: BookOpen },
    { id: 'notes', label: 'Notlarım', shortLabel: 'Notlarım', Icon: BookmarkCheck },
    { id: 'friends', label: 'Arkadaşlarım', shortLabel: 'Arkadaşlar', Icon: Users, badge: incomingRequests.length > 0 },
    { id: 'profile', label: 'Profilim & Modum', shortLabel: 'Profil', Icon: UserCircle },
  ];


  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';
  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:';
  const isNotFoundRoute = !isFileProtocol && currentPath !== '/' && currentPath !== '/index.html';

  if (isNotFoundRoute) {
    return (
      <div className="min-h-screen bg-[#0b0d12] flex items-center justify-center">
        <ErrorScreen
          code={404}
          onGoHome={() => {
            window.history.pushState({}, '', '/');
            window.location.reload();
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f1115] text-slate-200 flex flex-col md:flex-row">
      {showSplash && <LumenSplash statusText="ÇALIŞMA ALANIN HAZIRLANIYOR..." onFinish={() => setShowSplash(false)} />}
      {toast && (
        <div className="fixed top-5 right-5 z-50 bg-[#161920] border border-indigo-500/60 text-slate-100 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-medium">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="text-slate-500 hover:text-white ml-1"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      <aside className={`hidden md:flex md:flex-col bg-[#161920] border-r border-slate-800/80 transition-all duration-300 justify-between ${isSidebarOpen ? 'md:w-64 p-5' : 'md:w-20 p-3 items-center'}`}>
        <div className="w-full">
          <div className={`flex items-center mb-8 ${isSidebarOpen ? 'justify-between px-2' : 'justify-center'}`}>
            {isSidebarOpen && (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-rose-500 flex items-center justify-center font-bold text-white shadow-lg shrink-0">&</div>
                <div>
                  <h1 className="font-bold text-base text-white">Lumen</h1>
                  <p className="text-[11px] text-slate-400">{currentUser.exam} {currentUser.track && `• ${currentUser.track}`}</p>
                </div>
              </div>
            )}
            <button type="button" onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition">
              {isSidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
          </div>
          <nav className="space-y-1.5 w-full">
            {navItems.map(({ id, label, Icon, badge }) => (
              <button key={id} onClick={() => setActiveTab(id)} className={`w-full flex items-center rounded-xl text-sm font-medium transition ${isSidebarOpen ? 'justify-between px-3.5 py-2.5' : 'justify-center p-3'} ${activeTab === id ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/20' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}>
                <span className="flex items-center gap-3"><Icon className="w-4 h-4 shrink-0" />{isSidebarOpen && <span>{label}</span>}</span>
                {badge && <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0" />}
              </button>
            ))}
          </nav>
        </div>
        <div className="space-y-3 w-full">
          {isSidebarOpen && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5">
              <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs mb-1"><Flame className="w-4 h-4" /><span>Kod: {currentUser.invite_code}</span></div>
              <p className="text-[11px] text-slate-400">{activeTitle.label}</p>
            </div>
          )}
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 text-xs text-slate-500 hover:text-slate-300 py-2">
            <LogOut className="w-4 h-4 shrink-0" />{isSidebarOpen && <span>Çıkış Yap</span>}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col pb-20 md:pb-8">
        <header className="h-16 border-b border-slate-800/80 px-4 md:px-8 flex items-center justify-between bg-[#13161c]/80 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold text-white">{currentUser.name}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">{currentUser.exam} {currentUser.track}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={toggleSound} className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300" title={soundOn ? 'Sesleri Kapat' : 'Sesleri Aç'}>
              {soundOn ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>
            {incomingClassroomInvite && (
              <div className="flex items-center gap-2 bg-indigo-600/20 border border-indigo-500/40 rounded-xl px-3 py-1.5 text-xs">
                <span className="text-indigo-200 hidden md:inline">
                  <strong>{incomingClassroomInvite.hostName}</strong> ({incomingClassroomInvite.scheduledTime}) • {incomingClassroomInvite.subject}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    socket.emit('classroom:invite_respond', {
                      roomId: incomingClassroomInvite.roomId,
                      userId: currentUser.id,
                      userName: currentUser.name,
                      accepted: true,
                    });
                    setActiveClassroomRoomId(incomingClassroomInvite.roomId);
                    setIncomingClassroomInvite(null);
                    setActiveTab('classroom');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                >
                  Onayla
                </button>
                <button
                  type="button"
                  onClick={() => {
                    socket.emit('classroom:invite_respond', {
                      roomId: incomingClassroomInvite.roomId,
                      userId: currentUser.id,
                      userName: currentUser.name,
                      accepted: false,
                    });
                    setIncomingClassroomInvite(null);
                  }}
                  className="px-2 py-1 rounded-lg bg-rose-600/30 hover:bg-rose-600/50 text-rose-200 font-semibold"
                >
                  Reddet
                </button>
              </div>
            )}
            {incomingInvite && activeTab !== 'arena' && (
              <button onClick={() => setActiveTab('arena')} className="flex items-center gap-1.5 text-xs font-semibold bg-rose-500 text-white px-3 py-1.5 rounded-xl animate-pulse">
                <BellRing className="w-3.5 h-3.5" /><span>{incomingInvite.fromUser.name} Davet Etti!</span>
              </button>
            )}
            <button onClick={() => setActiveTab('profile')} className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 px-3 py-1.5 rounded-xl transition">
              <span className="text-xs text-amber-300 hidden sm:inline">{activeTitle.label}</span>
              <div className="w-7 h-7 rounded-lg bg-indigo-600 overflow-hidden flex items-center justify-center text-xs font-bold text-white">
                {currentUser.avatar_url ? <img src={currentUser.avatar_url} alt="Avatar" className="w-full h-full object-cover" /> : currentUser.name[0]}
              </div>
            </button>
          </div>
        </header>

        <div className="flex-1 p-4 md:p-8">
          {activeTab === 'arena' && <CoStudyArena currentUser={currentUser} friends={friends} onlineUserIds={onlineUserIds} incomingInvite={incomingInvite} recoveredRoom={recoveredRoom} onClearRecoveredRoom={() => setRecoveredRoom(null)} onClearInvite={() => setIncomingInvite(null)} onNavigateFriends={() => setActiveTab('friends')} onNotify={showToast} />}
          {activeTab === 'classroom' && <GroupClassroomView currentUser={currentUser} friends={friends} onlineUserIds={onlineUserIds} activeRoomId={activeClassroomRoomId} onSetActiveRoomId={setActiveClassroomRoomId} onNotify={showToast} />}
          {activeTab === 'focus' && <FocusRoom currentUser={currentUser} friends={friends} onNotify={showToast} soundEnabled={soundOn} onToggleSound={toggleSound} />}
          {activeTab === 'mock_exams' && <MockExamsView currentUser={currentUser} onNotify={showToast} initialSubject={quickMockSubject} onClearInitialSubject={() => setQuickMockSubject(null)} />}
          {activeTab === 'analytics' && <NetAnalyticsView currentUser={currentUser} />}
          {activeTab === 'journey' && <StudyJourneyView currentUser={currentUser} onNotify={showToast} onSyncTopicStatus={handleSyncTopicFromJourney} onOpenSubject={handleOpenSubjectFromJourney} onStartQuickMock={handleQuickMockFromJourney} />}
          {activeTab === 'roadmap' && <RoadmapView exam={currentUser.exam} track={currentUser.track} roadmap={currentUser.roadmap || []} onToggleTopic={handleToggleTopic} onAddTopic={handleAddTopic} onDeleteTopic={handleDeleteTopic} onChangeExam={() => setFlowStep('onboarding')} />}
          {activeTab === 'notes' && <NotesView userId={currentUser.id} />}
          {activeTab === 'friends' && <FriendManager currentUser={currentUser} friends={friends} incomingRequests={incomingRequests} outgoingRequests={outgoingRequests} onlineUserIds={onlineUserIds} onRefreshFriends={() => fetchFriendsData(currentUser.id)} onNotify={showToast} />}
          {activeTab === 'profile' && <UserProfile userId={currentUser.id} profile={{ name: currentUser.name, exam: currentUser.exam, track: currentUser.track, avatarUrl: currentUser.avatar_url, funnyTitle: activeTitle, motto: currentUser.motto }} onUpdateProfile={(u) => syncProfileToDB({ avatar_url: u.avatarUrl, funny_title: u.funnyTitle, motto: u.motto })} />}
        </div>
      </main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-[#161920]/95 backdrop-blur-md border-t border-slate-800 flex justify-around py-2.5 z-40">
        {navItems.slice(0, 5).map(({ id, shortLabel, Icon }) => (
          <button key={id} onClick={() => setActiveTab(id)} className={`flex flex-col items-center gap-1 text-[10px] font-medium ${activeTab === id ? 'text-indigo-400' : 'text-slate-400'}`}>
            <Icon className="w-5 h-5" /><span>{shortLabel}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
