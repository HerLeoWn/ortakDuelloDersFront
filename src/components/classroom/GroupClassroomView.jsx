import React, { useState, useEffect, useMemo } from 'react';
import { apiRequest, apiUpload } from '../../services/socket';
import { CLASSROOM_EVENTS, emitClassroomEvent, bindClassroomListeners } from '../../services/classroomSocket';
import {
  Users, CalendarClock, Sparkles, Shuffle, CheckCircle2, HelpCircle,
  MessageSquare, Mic, UploadCloud, Plus, Play, Award, Loader2, EyeOff, ArrowRight
} from 'lucide-react';

const SUBJECT_TOPICS = {
  Türkçe: ['Sözcükte Anlam', 'Cümlede Anlam', 'Paragrafta Ana Düşünce', 'Ses Bilgisi', 'Yazım Kuralları', 'Noktalama İşaretleri', 'Sözcük Türleri', 'Cümlenin Ögeleri', 'Anlatım Bozuklukları', 'Fiilimsiler'],
  Matematik: ['Temel Kavramlar', 'Sayı Basamakları', 'Bölme - Bölünebilme', 'Rasyonel Sayılar', 'Basit Eşitsizlikler', 'Mutlak Değer', 'Üslü Sayılar', 'Köklü Sayılar', 'Oran - Orantı', 'Problemler'],
  Fizik: ['Fizik Bilimine Giriş', 'Madde ve Özellikleri', 'Hareket ve Kuvvet', 'İş, Güç ve Enerji', 'Isı ve Sıcaklık', 'Elektrostatik', 'Elektrik Akımı', 'Optik', 'Dalgalar', 'Basınç'],
  Kimya: ['Kimya Bilimi', 'Atom ve Periyodik Sistem', 'Kimyasal Türler', 'Maddenin Halleri', 'Doğa ve Kimya', 'Kimyasal Hesaplamalar', 'Karışımlar', 'Asitler ve Bazlar', 'Kimya Her Yerde'],
  Biyoloji: ['Yaşam Bilimi', 'Hücre', 'Canlıların Sınıflandırılması', 'Hücre Bölünmeleri', 'Kalıtım', 'Ekosistem Ekolojisi'],
  Tarih: ['İlk ve Orta Çağlarda Türk Dünyası', 'İslamiyet Öncesi Türk Tarihi', 'Türk-İslam Devletleri', 'Osmanlı Kültür ve Medeniyeti', 'Osmanlı Dağılma Dönemi', 'Kurtuluş Savaşı Hazırlık', 'Atatürk İlkeleri ve İnkılap'],
  Coğrafya: ['Türkiye Coğrafi Konumu', 'Yer Şekilleri', 'İklim ve Bitki Örtüsü', 'Nüfus ve Yerleşme', 'Tarım ve Hayvancılık', 'Madenler ve Enerji', 'Ulaşım ve Ticaret'],
  Felsefe: ['Felsefeyi Tanıma', 'Bilgi Felsefesi', 'Varlık Felsefesi', 'Ahlak Felsefesi', 'Sanat Felsefesi', 'Din Felsefesi', 'Siyaset Felsefesi'],
};

const SUBJECTS = Object.keys(SUBJECT_TOPICS);

// phase: 'setup' | 'lobby' | 'lottery' | 'prep' | 'live' | 'qna' | 'extra_review' | 'quiz' | 'done'
export default function GroupClassroomView({ currentUser, friends = [], onlineUserIds = [], onNotify }) {
  const [phase, setPhase] = useState('setup');
  const [groupTitle, setGroupTitle] = useState('Akşam Çalışma Grubu');
  const [scheduledTime, setScheduledTime] = useState('21:00');
  const [studyMinutes, setStudyMinutes] = useState(25);
  const [presentMinutes, setPresentMinutes] = useState(10);
  const [selectedInviteIds, setSelectedInviteIds] = useState([]);

  // Oylama & katılımcılar
  const [votes, setVotes] = useState({}); // { userId: subject }
  const [myVote, setMyVote] = useState('Türkçe');
  const [winningSubject, setWinningSubject] = useState('Türkçe');

  // Kura
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinText, setSpinText] = useState('');
  const [assignments, setAssignments] = useState([]); // [{ userId, userName, topic, studyMinutes, presentMinutes, ready, questions: [] }]

  // Soru ekleme
  const [manualStem, setManualStem] = useState('');
  const [manualOpts, setManualOpts] = useState(['', '', '', '', '']);
  const [manualCorrect, setManualCorrect] = useState(0);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  // Canlı anlatım & hayalet "Anlamadım"
  const [activePresenterIdx, setActivePresenterIdx] = useState(0);
  const [showNotUnderstoodBox, setShowNotUnderstoodBox] = useState(false);
  const [doubtText, setDoubtText] = useState('');
  const [ghostDoubts, setGhostDoubts] = useState([]); // [{ id, userId, userName, presenterName, topic, text, understoodIds: [], notUnderstoodIds: [], resolved: false }]

  // Test
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizSelected, setQuizSelected] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});

  const roomId = useMemo(() => `grp_${currentUser?.id || 'u'}`, [currentUser?.id]);

  const participants = useMemo(() => {
    const invited = friends.filter((f) => selectedInviteIds.includes(f.id));
    return [
      { id: currentUser?.id, name: `${currentUser?.name || 'Sen'} (Sen)` },
      ...invited.map((f) => ({ id: f.id, name: f.name })),
    ];
  }, [currentUser, friends, selectedInviteIds]);

  useEffect(() => {
    const unbind = bindClassroomListeners({
      [CLASSROOM_EVENTS.STATE_SYNC]: () => {},
    });
    return unbind;
  }, []);

  const toggleInvite = (fid) => {
    setSelectedInviteIds((prev) =>
      prev.includes(fid) ? prev.filter((id) => id !== fid) : [...prev, fid]
    );
  };

  const handleCreateGroup = () => {
    const nextVotes = { ...votes, [currentUser.id]: myVote };
    setVotes(nextVotes);
    emitClassroomEvent(CLASSROOM_EVENTS.JOIN, {
      roomId,
      userId: currentUser?.id,
      userName: currentUser?.name,
      role: 'host',
    });
    onNotify?.(`${groupTitle} (${scheduledTime}) için ${selectedInviteIds.length} arkadaşa randevu daveti gönderildi.`);
    setPhase('lobby');
  };

  const handleStartLottery = () => {
    const counts = {};
    Object.values({ ...votes, [currentUser.id]: myVote }).forEach((s) => {
      counts[s] = (counts[s] || 0) + 1;
    });
    const topSubject = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || myVote;
    setWinningSubject(topSubject);
    setPhase('lottery');
    setIsSpinning(true);

    const pool = [...(SUBJECT_TOPICS[topSubject] || SUBJECT_TOPICS.Türkçe)];
    let tick = 0;
    const timer = setInterval(() => {
      tick += 1;
      setSpinText(pool[Math.floor(Math.random() * pool.length)]);
      if (tick >= 18) {
        clearInterval(timer);
        // Herkese rastgele benzersiz konu ata
        const shuffled = [...pool].sort(() => Math.random() - 0.5);
        const list = participants.map((p, idx) => ({
          userId: p.id,
          userName: p.name,
          topic: shuffled[idx % shuffled.length],
          studyMinutes,
          presentMinutes,
          ready: false,
          questions: [],
        }));
        setAssignments(list);
        setIsSpinning(false);
      }
    }, 110);
  };

  const myAssignment = assignments.find((a) => String(a.userId) === String(currentUser?.id));
  const allQuizQuestions = useMemo(
    () => assignments.flatMap((a) => a.questions.map((q) => ({ ...q, author: a.userName, topic: a.topic }))),
    [assignments]
  );

  const updateMyQuestions = (newQuestions) => {
    setAssignments((prev) =>
      prev.map((a) =>
        String(a.userId) === String(currentUser?.id)
          ? { ...a, questions: [...a.questions, ...newQuestions] }
          : a
      )
    );
  };

  const handleAddManualQuestion = () => {
    if (!manualStem.trim()) return;
    const opts = manualOpts.map((o, i) => `${String.fromCharCode(65 + i)}) ${o.trim() || `Seçenek ${i + 1}`}`);
    updateMyQuestions([{
      id: `m_${Date.now()}`,
      text: manualStem.trim(),
      options: opts,
      correctIndex: manualCorrect,
      explanation: `Doğru cevap ${String.fromCharCode(65 + manualCorrect)} seçeneğidir.`,
      source: 'Manuel',
    }]);
    setManualStem('');
    setManualOpts(['', '', '', '', '']);
  };

  const handleAiGenerate = async (count = 5) => {
    if (!myAssignment || isGeneratingAi) return;
    setIsGeneratingAi(true);
    try {
      const data = await apiRequest('/api/ocr/generate', {
        method: 'POST',
        body: JSON.stringify({
          ownerName: currentUser.name,
          topicName: `${winningSubject} - ${myAssignment.topic}`,
          count,
        }),
      });
      updateMyQuestions(data.questions || []);
      onNotify?.(`${(data.questions || []).length} soru yapay zeka ile havuza eklendi.`);
    } catch {
      onNotify?.('Yapay zeka soru üretimi başarısız oldu.');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleUploadPages = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !myAssignment) return;
    setIsScanning(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('pages', f));
      fd.append('ownerName', currentUser.name);
      fd.append('topicName', `${winningSubject} - ${myAssignment.topic}`);
      const data = await apiUpload('/api/ocr/scan-pages', fd);
      updateMyQuestions(data.questions || []);
    } finally {
      setIsScanning(false);
      e.target.value = '';
    }
  };

  const handleReadyToPresent = () => {
    setAssignments((prev) =>
      prev.map((a) =>
        String(a.userId) === String(currentUser?.id) ? { ...a, ready: true } : a
      )
    );
    setPhase('live');
    setActivePresenterIdx(0);
  };

  const activePresenter = assignments[activePresenterIdx] || null;
  const isMePresenting = activePresenter && String(activePresenter.userId) === String(currentUser?.id);

  const handleSendGhostDoubt = () => {
    if (!doubtText.trim() || !activePresenter) return;
    setGhostDoubts((prev) => [
      ...prev,
      {
        id: `d_${Date.now()}`,
        userId: currentUser.id,
        userName: currentUser.name,
        presenterName: activePresenter.userName,
        topic: activePresenter.topic,
        text: doubtText.trim(),
        understoodIds: [],
        notUnderstoodIds: [currentUser.id],
        resolved: false,
      },
    ]);
    setDoubtText('');
    setShowNotUnderstoodBox(false);
    onNotify?.('Sorun hayalet kutuya kaydedildi. Ders bölünmesin diye anlatım bitince açılacak.');
  };

  const handleFinishLesson = () => {
    setPhase('qna');
  };

  const handleMarkDoubtFeedback = (doubtId, understood) => {
    setGhostDoubts((prev) =>
      prev.map((d) => {
        if (d.id !== doubtId) return d;
        const understoodIds = understood
          ? Array.from(new Set([...d.understoodIds, currentUser.id]))
          : d.understoodIds.filter((id) => id !== currentUser.id);
        const notUnderstoodIds = !understood
          ? Array.from(new Set([...d.notUnderstoodIds, currentUser.id]))
          : d.notUnderstoodIds.filter((id) => id !== currentUser.id);
        return { ...d, understoodIds, notUnderstoodIds };
      })
    );
  };

  const needsExtraReview = ghostDoubts.filter(
    (d) => d.notUnderstoodIds.length > 0 && d.understoodIds.length >= 0
  );

  // 1. KURULUM & RANDEVU DAVETİ
  if (phase === 'setup') {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
          <div>
            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">Grup Sınıfı & Öğretmen Modu</span>
            <h1 className="text-2xl font-bold text-white mt-1">Yeni Çalışma Grubu & Randevu Oluştur</h1>
            <p className="text-xs text-slate-400 mt-1">Arkadaşlarına randevu gönder, çoğunluğun seçtiği dersten rastgele konu kurası çekilsin.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="text-slate-400">Grup Adı</span>
              <input value={groupTitle} onChange={(e) => setGroupTitle(e.target.value)} className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-white outline-none focus:border-indigo-500" />
            </label>
            <label className="space-y-1.5 text-xs">
              <span className="text-slate-400">Randevu Saati</span>
              <input type="time" value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-white outline-none focus:border-indigo-500" />
            </label>
            <label className="space-y-1.5 text-xs">
              <span className="text-slate-400">Çalışma Süresi (dk)</span>
              <input type="number" min={5} max={120} value={studyMinutes} onChange={(e) => setStudyMinutes(Number(e.target.value))} className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-white outline-none focus:border-indigo-500" />
            </label>
            <label className="space-y-1.5 text-xs">
              <span className="text-slate-400">Anlatım Süresi (dk)</span>
              <input type="number" min={3} max={60} value={presentMinutes} onChange={(e) => setPresentMinutes(Number(e.target.value))} className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-white outline-none focus:border-indigo-500" />
            </label>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-300">Senin Ders Tercihin</span>
            <div className="flex flex-wrap gap-2">
              {SUBJECTS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setMyVote(subj)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                    myVote === subj
                      ? 'bg-indigo-600 text-white border-indigo-500'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-400" />
              Davet Edilecek Arkadaşlar ({selectedInviteIds.length} seçili)
            </span>
            {friends.length === 0 ? (
              <p className="text-xs text-slate-500 bg-slate-900/60 border border-slate-800 rounded-xl p-3">
                Henüz ekli arkadaşın yok. Tek başına akışı test etmek için doğrudan grubu başlatabilirsin.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {friends.map((f) => {
                  const online = onlineUserIds.includes(f.id);
                  const picked = selectedInviteIds.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => toggleInvite(f.id)}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs transition ${
                        picked
                          ? 'bg-indigo-600/20 border-indigo-500 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${online ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                        {f.name}
                      </span>
                      {picked && <CheckCircle2 className="w-4 h-4 text-indigo-400" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleCreateGroup}
            className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm py-3.5 rounded-2xl transition"
          >
            <CalendarClock className="w-4 h-4" />
            <span>Grubu Aç ve Randevu Davetlerini Gönder</span>
          </button>
        </div>
      </div>
    );
  }

  // 2. OYLAMA & LOBİ
  if (phase === 'lobby') {
    return (
      <div className="max-w-3xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-emerald-400">Randevu Saati: {scheduledTime}</span>
            <h2 className="text-xl font-bold text-white mt-0.5">{groupTitle}</h2>
          </div>
          <span className="text-xs bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-slate-300">
            {participants.length} Katılımcı
          </span>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs text-slate-300">
          <p className="font-semibold text-white">Davet Mesajı Önizlemesi:</p>
          <p className="italic text-slate-400">
            "{currentUser.name} saat {scheduledTime} için <strong>{myVote}</strong> çalışma grubu randevusu oluşturdu. Katılmayı onaylıyor musun?"
          </p>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-300">Çoğunluk için Ders Oyu Değiştir</span>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => { setMyVote(subj); setVotes((v) => ({ ...v, [currentUser.id]: subj })); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  myVote === subj ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleStartLottery}
          className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm py-3.5 rounded-2xl transition"
        >
          <Shuffle className="w-4 h-4" />
          <span>Oylamayı Bitir & Konu Kurasını Çek</span>
        </button>
      </div>
    );
  }

  // 3. ANİMASYONLU RASTGELE KONU KURASI
  if (phase === 'lottery') {
    return (
      <div className="max-w-3xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6 text-center">
        <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Seçilen Ders: {winningSubject}</span>
        {isSpinning ? (
          <div className="py-12 space-y-4">
            <Shuffle className="w-10 h-10 text-indigo-400 animate-spin mx-auto" />
            <p className="text-xs text-slate-400">Konular herkese rastgele dağıtılıyor...</p>
            <div className="text-2xl font-bold text-white bg-slate-900 border border-indigo-500/40 rounded-2xl py-5 px-6 inline-block min-w-[260px]">
              {spinText}
            </div>
          </div>
        ) : (
          <div className="space-y-5 text-left">
            <h2 className="text-xl font-bold text-white text-center">Kura Sonuçları & Süre Planı</h2>
            <div className="space-y-2.5">
              {assignments.map((a) => (
                <div key={a.userId} className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
                  <div>
                    <p className="text-sm font-bold text-white">{a.userName}</p>
                    <p className="text-xs text-indigo-400 mt-0.5">{winningSubject} — {a.topic}</p>
                  </div>
                  <div className="flex gap-2 text-[11px]">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300">Çalışma: {a.studyMinutes} dk</span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400">Anlatım: {a.presentMinutes} dk</span>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPhase('prep')}
              className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm py-3.5 rounded-2xl transition"
            >
              <span>Anlatmaya Hazırım & Soru Hazırla</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    );
  }

  // 4. ANLATMAYA HAZIRIM & 3'LÜ SORU EKLEME
  if (phase === 'prep') {
    const myQCount = myAssignment?.questions?.length || 0;
    return (
      <div className="max-w-4xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <span className="text-xs font-semibold text-indigo-400">Senin Konun</span>
            <h2 className="text-xl font-bold text-white">{winningSubject} — {myAssignment?.topic}</h2>
          </div>
          <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-xl font-semibold">
            Hazırlanan Soru: {myQCount}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-white flex items-center gap-2"><Sparkles className="w-4 h-4 text-indigo-400" /> Yapay Zeka ile Soru Üret</h3>
            <p className="text-[11px] text-slate-400">Konundan otomatik 5 şıklı ve çözümlü soru üret.</p>
            <div className="flex gap-2">
              <button type="button" disabled={isGeneratingAi} onClick={() => handleAiGenerate(5)} className="flex-1 bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/30 text-indigo-200 text-xs font-semibold py-2.5 rounded-xl transition">
                {isGeneratingAi ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : '+5 Soru Üret'}
              </button>
              <button type="button" disabled={isGeneratingAi} onClick={() => handleAiGenerate(10)} className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-2.5 rounded-xl transition">
                +10 Soru Üret
              </button>
            </div>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-white flex items-center gap-2"><UploadCloud className="w-4 h-4 text-emerald-400" /> Test Kitabından Yükle</h3>
            <label className="block border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-xl p-4 text-center cursor-pointer text-xs text-slate-300 transition">
              {isScanning ? 'Sayfalar taranıyor...' : 'Fotoğraf Seç (Çoklu)'}
              <input type="file" multiple accept="image/*" onChange={handleUploadPages} className="hidden" />
            </label>
          </div>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-white flex items-center gap-2"><Plus className="w-4 h-4 text-amber-400" /> Kendi Sorunu Yaz</h3>
          <textarea value={manualStem} onChange={(e) => setManualStem(e.target.value)} placeholder="Soru metnini yaz..." rows={2} className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-white outline-none focus:border-indigo-500" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {manualOpts.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input type="radio" name="correctOpt" checked={manualCorrect === idx} onChange={() => setManualCorrect(idx)} />
                <input value={opt} onChange={(e) => setManualOpts((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))} placeholder={`${String.fromCharCode(65 + idx)} şıkkı`} className="flex-1 rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white" />
              </div>
            ))}
          </div>
          <button type="button" onClick={handleAddManualQuestion} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold">Soruyu Havuza Ekle</button>
        </div>

        <button
          type="button"
          onClick={handleReadyToPresent}
          className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm py-3.5 rounded-2xl transition"
        >
          <Mic className="w-4 h-4" />
          <span>Anlatıma Başla ({allQuizQuestions.length} soru hazır)</span>
        </button>
      </div>
    );
  }

  // 5. CANLI ANLATIM & HAYALET "ANLAMADIM" KUTUSU
  if (phase === 'live') {
    return (
      <div className="max-w-4xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5" /> Anlatıcı: {activePresenter?.userName}
            </span>
            <h2 className="text-xl font-bold text-white mt-0.5">{winningSubject} — {activePresenter?.topic}</h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-slate-400">
            <EyeOff className="w-3.5 h-3.5" />
            Hayalet kutu anlatıcıdan gizli
          </span>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 text-center space-y-4">
          <p className="text-sm text-slate-300">
            Konu anlatılırken anlamadığın bir yer olursa aşağıdaki butona bas; notun <strong className="text-white">hayalet kutuda</strong> birikir ve ders bölünmeden anlatım bitince açılır.
          </p>

          <button
            type="button"
            onClick={() => setShowNotUnderstoodBox((v) => !v)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/40 text-amber-300 font-bold text-sm transition"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Anlamadım (Not İlet)</span>
          </button>

          {showNotUnderstoodBox && (
            <div className="max-w-lg mx-auto text-left space-y-2 pt-2">
              <textarea
                value={doubtText}
                onChange={(e) => setDoubtText(e.target.value)}
                placeholder="Hangi noktayı anlamadığını kısaca yaz..."
                rows={2}
                className="w-full rounded-xl bg-slate-950 border border-amber-500/40 p-3 text-xs text-white outline-none"
              />
              <button
                type="button"
                onClick={handleSendGhostDoubt}
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
              >
                Hayalet Kutuya İlet
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3 justify-between">
          {activePresenterIdx < assignments.length - 1 ? (
            <button
              type="button"
              onClick={() => setActivePresenterIdx((i) => i + 1)}
              className="px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
            >
              Sıradaki Anlatıcıya Geç
            </button>
          ) : (
            <div />
          )}
          <button
            type="button"
            onClick={handleFinishLesson}
            className="px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
          >
            {isMePresenting ? 'Dersi Bitir ve Soruları Aç' : 'Anlatımı Bitir & Soru-Cevaba Geç'}
          </button>
        </div>
      </div>
    );
  }

  // 6. DERS BİTTİ → SORU-CEVAP PANELİ (HAYALET SORULAR AÇILIR)
  if (phase === 'qna') {
    return (
      <div className="max-w-4xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div>
          <span className="text-xs font-semibold text-amber-400">Ders Bitti • Sohbet Paneli Açık</span>
          <h2 className="text-xl font-bold text-white mt-0.5">Biriken Sorular & Anlaşıldı Oylaması</h2>
          <p className="text-xs text-slate-400 mt-1">Öğretmen soruları sözlü/yazılı cevaplar; anlaşılmayanlar en sonda ekstra tekrara alınır.</p>
        </div>

        {ghostDoubts.length === 0 ? (
          <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-6 text-center text-xs text-emerald-300">
            Hiç hayalet soru gelmedi! Doğrudan ortak teste geçebilirsiniz.
          </div>
        ) : (
          <div className="space-y-3">
            {ghostDoubts.map((d) => (
              <div key={d.id} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5 text-amber-400" /> {d.userName} ({d.topic})</span>
                  <span className="text-[11px] text-slate-400">Anladım: {d.understoodIds.length} • Anlamadım: {d.notUnderstoodIds.length}</span>
                </div>
                <p className="text-sm text-slate-200">{d.text}</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleMarkDoubtFeedback(d.id, true)} className="px-3.5 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
                    Anladım
                  </button>
                  <button type="button" onClick={() => handleMarkDoubtFeedback(d.id, false)} className="px-3.5 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 text-rose-300 text-xs font-semibold border border-rose-500/30">
                    Hâlâ Anlamadım
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setPhase(needsExtraReview.length > 0 ? 'extra_review' : 'quiz')}
          className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm py-3.5 rounded-2xl transition"
        >
          <span>{needsExtraReview.length > 0 ? `Ekstra Tekrara Geç (${needsExtraReview.length})` : 'Ortak Teste Geç'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // 7. EKSTRA TEKRAR
  if (phase === 'extra_review') {
    return (
      <div className="max-w-3xl mx-auto bg-[#161920] border border-amber-500/30 rounded-3xl p-6 md:p-8 space-y-5">
        <h2 className="text-xl font-bold text-white">Ekstra Tekrar Kuyruğu</h2>
        <p className="text-xs text-slate-400">Çoğunluk anladıktan sonra hâlâ soru işareti kalan noktalar aşağıda toplandı:</p>
        <div className="space-y-2.5">
          {needsExtraReview.map((d) => (
            <div key={d.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <p className="text-xs font-bold text-amber-300">{d.topic} — {d.userName}</p>
              <p className="text-sm text-white mt-1">{d.text}</p>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPhase('quiz')}
          className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm py-3.5 rounded-2xl transition"
        >
          <Play className="w-4 h-4" />
          <span>Tekrar Tamamlandı, Teste Başla</span>
        </button>
      </div>
    );
  }

  // 8. ORTAK TEST
  if (phase === 'quiz') {
    const q = allQuizQuestions[quizIdx];
    if (!q) {
      return (
        <div className="max-w-lg mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-8 text-center space-y-4">
          <Award className="w-10 h-10 text-emerald-400 mx-auto" />
          <h2 className="text-xl font-bold text-white">Grup Çalışması Tamamlandı!</h2>
          <p className="text-xs text-slate-400">Test için havuzda soru bulunmadığından oturum kapatıldı.</p>
          <button type="button" onClick={() => setPhase('setup')} className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">Yeni Grup Kur</button>
        </div>
      );
    }
    const answered = quizAnswers[quizIdx] !== undefined;
    return (
      <div className="max-w-3xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-5">
        <div className="flex justify-between text-xs text-slate-400">
          <span>{q.topic} ({q.author})</span>
          <span>Soru {quizIdx + 1} / {allQuizQuestions.length}</span>
        </div>
        <p className="text-sm font-medium text-white leading-relaxed">{q.text}</p>
        <div className="space-y-2">
          {q.options.map((opt, idx) => {
            const isPicked = quizSelected === idx;
            const isCorrect = idx === q.correctIndex;
            let cls = 'bg-slate-900 border-slate-800 text-slate-200 hover:border-indigo-500';
            if (answered && isCorrect) cls = 'bg-emerald-500/15 border-emerald-500 text-emerald-300';
            else if (answered && isPicked && !isCorrect) cls = 'bg-rose-500/15 border-rose-500 text-rose-300';
            else if (isPicked) cls = 'bg-indigo-600/20 border-indigo-500 text-white';
            return (
              <button
                key={idx}
                type="button"
                disabled={answered}
                onClick={() => setQuizSelected(idx)}
                className={`w-full text-left px-4 py-3 rounded-xl border text-xs transition ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
        {answered && (
          <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-2xl p-4 text-xs text-indigo-200">
            <strong>Açıklama:</strong> {q.explanation}
          </div>
        )}
        <div className="flex justify-end gap-2">
          {!answered ? (
            <button
              type="button"
              disabled={quizSelected === null}
              onClick={() => setQuizAnswers((p) => ({ ...p, [quizIdx]: quizSelected }))}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 disabled:opacity-50 text-white text-xs font-bold"
            >
              Cevabı Onayla
            </button>
          ) : quizIdx < allQuizQuestions.length - 1 ? (
            <button
              type="button"
              onClick={() => { setQuizIdx((i) => i + 1); setQuizSelected(null); }}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              Sonraki Soru
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              Bitir ve Başa Dön
            </button>
          )}
        </div>
      </div>
    );
  }

  return null;
}
