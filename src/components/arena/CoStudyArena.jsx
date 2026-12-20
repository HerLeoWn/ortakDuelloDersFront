import React, { useState, useEffect, useMemo } from 'react';
import { socket, apiUpload, apiRequest } from '../../services/socket';
import CoinTossModal from './CoinTossModal';
import DrawingCanvas from './DrawingCanvas';
import ClassroomModePanel from './ClassroomModePanel';
import { createClassroomSession } from '../../utils/classroomState';
import { CLASSROOM_EVENTS, bindClassroomListeners, emitClassroomEvent } from '../../services/classroomSocket';
import QuestionTimerBar from './QuestionTimerBar';
import TopicSelector from '../ui/TopicSelector';
import OcrPreviewModal from './OcrPreviewModal';
import {
  Plus, UploadCloud, Sparkles, CheckCircle2, XCircle, Lock, ArrowRight,
  Paintbrush, Send, ScanText, Rocket, Loader2, Bot, BookOpen,
  BookmarkPlus, Check, Trophy, WifiOff, Wifi, DoorOpen
} from 'lucide-react';

export default function CoStudyArena({
  currentUser, friends, onlineUserIds, incomingInvite,
  recoveredRoom, onClearRecoveredRoom, onClearInvite, onNavigateFriends, onNotify
}) {
  const [showClassroomMode, setShowClassroomMode] = useState(false);
  const [classroomSession, setClassroomSession] = useState(() =>
    createClassroomSession({
      sessionId: 'default_room',
      topic: 'Genel',
      presenterId: null,
    })
  );


  const [stage, setStage] = useState('invite_topics');
  const [roomId, setRoomId] = useState(null);
  const [roomData, setRoomData] = useState(null);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [showFriendPicker, setShowFriendPicker] = useState(false);
  const [partnerConnBanner, setPartnerConnBanner] = useState(null);

  const [myTopic, setMyTopic] = useState('');
  const [partnerTopic, setPartnerTopic] = useState('');
  const [topicQueue, setTopicQueue] = useState([]);
  const [activeRound, setActiveRound] = useState(0);

  useEffect(() => {
    if (!roomId) return;
    setClassroomSession((prev) =>
      prev.sessionId === roomId
        ? prev
        : createClassroomSession({
            sessionId: roomId,
            topic: myTopic || prev.topic || 'Genel',
            presenterId: prev.presenterId || currentUser?.id || null,
          })
    );
    emitClassroomEvent(CLASSROOM_EVENTS.JOIN, {
      roomId,
      userId: currentUser?.id,
      userName: currentUser?.name || currentUser?.username || 'Katılımcı',
      role: 'student',
    });
  }, [roomId, myTopic, currentUser?.id, currentUser?.name, currentUser?.username]);

  useEffect(() => {
    const unbind = bindClassroomListeners({
      [CLASSROOM_EVENTS.STATE_SYNC]: (nextSession) => {
        if (nextSession && typeof nextSession === 'object') {
          setClassroomSession((prev) => ({
            ...createClassroomSession({
              sessionId: nextSession.sessionId || prev.sessionId || "default_room",
              topic: nextSession.topic || prev.topic || "Genel",
              presenterId: nextSession.presenterId ?? prev.presenterId ?? null,
            }),
            ...nextSession,
            prePoolQuestions: Array.isArray(nextSession.prePoolQuestions) ? nextSession.prePoolQuestions : [],
            questionPool: Array.isArray(nextSession.questionPool) ? nextSession.questionPool : [],
            groupedCards: Array.isArray(nextSession.groupedCards) ? nextSession.groupedCards : [],
            laterQueue: Array.isArray(nextSession.laterQueue) ? nextSession.laterQueue : [],
            quizDraft: Array.isArray(nextSession.quizDraft) ? nextSession.quizDraft : [],
          }));
        }
      },
    });
    return unbind;
  }, []);


  const dynamicTopics = useMemo(() => {
    const list = new Set();
    const extract = (rm) => {
      if (!Array.isArray(rm)) return;
      rm.forEach((c) => {
        if (c.subject) list.add(`${c.subject} - Genel Tekrar`);
        (c.topics || []).forEach((t) => { if (t.title) list.add(`${c.subject} - ${t.title}`); });
      });
    };
    extract(currentUser.roadmap);
    if (selectedFriend?.roadmap) extract(selectedFriend.roadmap);
    if (list.size === 0) { list.add('Türkçe - Paragraf'); list.add('Matematik - Temel Kavramlar'); }
    return Array.from(list);
  }, [currentUser.roadmap, selectedFriend]);


  useEffect(() => { if (dynamicTopics.length > 0 && !myTopic) setMyTopic(dynamicTopics[0]); }, [dynamicTopics, myTopic]);

  const [isScanning, setIsScanning] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [myQueuedQuestions, setMyQueuedQuestions] = useState([]);
  const [myQuestionsSubmitted, setMyQuestionsSubmitted] = useState(false);
  const [showOcrPreview, setShowOcrPreview] = useState(false);

  const [mergedQuestions, setMergedQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [draftAnswer, setDraftAnswer] = useState(null); // Onaylanmadan önce değiştirilebilir şık
  const [myAnswer, setMyAnswer] = useState(null);
  const [partnerAnswer, setPartnerAnswer] = useState(null);
  const [myNextConfirmed, setMyNextConfirmed] = useState(false);
  const [partnerNextConfirmed, setPartnerNextConfirmed] = useState(false);
  const [myScore, setMyScore] = useState(0);
  const [partnerScore, setPartnerScore] = useState(0);
  const [usedCanvasInRound, setUsedCanvasInRound] = useState(false);
  const [summaryMeta, setSummaryMeta] = useState({ hasSecondRound: false, secondTopic: null });
  const [showCanvas, setShowCanvas] = useState(false);
  const [chatNotes, setChatNotes] = useState([]);
  const [noteInput, setNoteInput] = useState('');
  const [showSaveNoteBox, setShowSaveNoteBox] = useState(false);
  const [customNoteDraft, setCustomNoteDraft] = useState('');
  const [noteSavedSuccess, setNoteSavedSuccess] = useState(false);
  const [aiExplanation, setAiExplanation] = useState('');
  const [loadingAiExplain, setLoadingAiExplain] = useState(false);

  const partnerDisplayName = selectedFriend?.name || incomingInvite?.fromUser?.name || 'Çalışma Arkadaşın';

  const resetToLobby = () => {
    setStage('invite_topics'); setRoomId(null); setRoomData(null); setSelectedFriend(null);
    setMyQueuedQuestions([]); setMyQuestionsSubmitted(false); setMergedQuestions([]);
    setCurrentIdx(0); setDraftAnswer(null); setMyAnswer(null); setPartnerAnswer(null);
    setMyNextConfirmed(false); setPartnerNextConfirmed(false);
    setShowCanvas(false); setChatNotes([]); setAiExplanation(''); setPartnerConnBanner(null);
  };

  const handleLeaveRoom = () => {
    if (roomId) socket.emit('leave_room', { roomId, userId: currentUser.id, userName: currentUser.name });
    onNotify?.('Ortak çalışma oturumundan ayrıldın.');
    resetToLobby();
  };

  useEffect(() => {
    if (!recoveredRoom) return;
    setRoomId(recoveredRoom.roomId); setRoomData(recoveredRoom);
    setTopicQueue(recoveredRoom.topicQueue || []); setActiveRound(recoveredRoom.activeRound || 0);
    setMergedQuestions(recoveredRoom.mergedQuestions || []); setCurrentIdx(recoveredRoom.currentIdx || 0);
    setChatNotes(recoveredRoom.chatNotes || []);

    const myP = recoveredRoom.players?.[currentUser.id];
    const otherP = Object.values(recoveredRoom.players || {}).find((p) => String(p.id) !== String(currentUser.id));
    if (myP) {
      setMyTopic(myP.topic); setMyAnswer(myP.answer); setDraftAnswer(null); setMyScore(myP.score || 0);
      setMyNextConfirmed(!!myP.readyForNext);
      if (myP.questions?.length > 0) { setMyQueuedQuestions(myP.questions); setMyQuestionsSubmitted(true); }
    }
    if (otherP) {
      setSelectedFriend({ id: otherP.id, name: otherP.name }); setPartnerTopic(otherP.topic);
      setPartnerAnswer(otherP.answer); setPartnerScore(otherP.score || 0); setPartnerNextConfirmed(!!otherP.readyForNext);
    }
    if (recoveredRoom.stage) setStage(recoveredRoom.stage);
    setPartnerConnBanner({ status: 'reconnected', userName: 'Oturum' });
    setTimeout(() => setPartnerConnBanner(null), 4000);
    onClearRecoveredRoom?.();
  }, [recoveredRoom, currentUser.id]);

  useEffect(() => {
    if (incomingInvite) {
      setRoomId(incomingInvite.roomId); setSelectedFriend(incomingInvite.fromUser); setPartnerTopic(incomingInvite.topic);
    }
  }, [incomingInvite]);

  useEffect(() => {
    const onRoomUpdated = (room) => {
      setRoomData(room);
      const ids = Object.keys(room.players);
      if (ids.length === 2) {
        const otherId = ids.find((id) => id !== String(currentUser.id));
        if (otherId) setPartnerTopic(room.players[otherId].topic);
        if (stage === 'waiting_partner') setStage('coin_toss');
      }
    };
    const onSessionReady = ({ questions }) => {
      setMergedQuestions(questions); setCurrentIdx(0); setDraftAnswer(null); setMyAnswer(null); setPartnerAnswer(null);
      setMyNextConfirmed(false); setPartnerNextConfirmed(false); setMyScore(0); setPartnerScore(0);
      setUsedCanvasInRound(false); setAiExplanation(''); setShowSaveNoteBox(false); setNoteSavedSuccess(false);
      setStage('ready_modal');
    };
    const onAnswersUpdated = (players) => {
      const otherId = Object.keys(players).find((id) => id !== String(currentUser.id));
      if (otherId) setPartnerAnswer(players[otherId].answer);
    };
    const onNextConfirmUpdated = (players) => {
      const otherId = Object.keys(players).find((id) => id !== String(currentUser.id));
      if (otherId) setPartnerNextConfirmed(!!players[otherId].readyForNext);
    };
    const onMoveToQuestion = ({ currentIdx: nextIdx }) => {
      setCurrentIdx(nextIdx); setDraftAnswer(null); setMyAnswer(null); setPartnerAnswer(null);
      setMyNextConfirmed(false); setPartnerNextConfirmed(false);
      setShowCanvas(false); setChatNotes([]); setAiExplanation('');
      setShowSaveNoteBox(false); setNoteSavedSuccess(false);
    };
    const onRoundSummaryReady = (meta) => { setSummaryMeta(meta); setStage('round_summary'); };
    const onStartSecondRound = ({ room }) => {
      setActiveRound(1); setRoomData(room); setMyQueuedQuestions([]); setMyQuestionsSubmitted(false);
      setDraftAnswer(null); setMyAnswer(null); setPartnerAnswer(null);
      setMyNextConfirmed(false); setPartnerNextConfirmed(false);
      setShowCanvas(false); setAiExplanation(''); setStage('upload');
    };
    const onPartnerLeftRoom = ({ userName }) => {
      onNotify?.(`${userName} sınavdan ayrıldı. Oturum sonlandırıldı.`);
      resetToLobby();
    };
    const onReceiveNote = (note) => setChatNotes((prev) => [...prev, note]);
    const onPartnerConnStatus = (info) => {
      setPartnerConnBanner(info);
      if (info.status === 'reconnected') setTimeout(() => setPartnerConnBanner(null), 4000);
    };

    socket.on('room_updated', onRoomUpdated);
    socket.on('session_ready', onSessionReady);
    socket.on('answers_updated', onAnswersUpdated);
    socket.on('next_confirm_updated', onNextConfirmUpdated);
    socket.on('move_to_question', onMoveToQuestion);
    socket.on('round_summary_ready', onRoundSummaryReady);
    socket.on('start_second_round', onStartSecondRound);
    socket.on('session_finished', resetToLobby);
    socket.on('partner_left_room', onPartnerLeftRoom);
    socket.on('receive_explanation_note', onReceiveNote);
    socket.on('partner_connection_status', onPartnerConnStatus);

    return () => {
      socket.off('room_updated', onRoomUpdated);
      socket.off('session_ready', onSessionReady);
      socket.off('answers_updated', onAnswersUpdated);
      socket.off('next_confirm_updated', onNextConfirmUpdated);
      socket.off('move_to_question', onMoveToQuestion);
      socket.off('round_summary_ready', onRoundSummaryReady);
      socket.off('start_second_round', onStartSecondRound);
      socket.off('session_finished', resetToLobby);
      socket.off('partner_left_room', onPartnerLeftRoom);
      socket.off('receive_explanation_note', onReceiveNote);
      socket.off('partner_connection_status', onPartnerConnStatus);
    };
  }, [currentUser.id, stage, onNotify]);

  useEffect(() => {
    const q = mergedQuestions[currentIdx];
    if (!q || myAnswer === null || partnerAnswer === null) return;
    if (myAnswer !== q.correctIndex && partnerAnswer !== q.correctIndex && !aiExplanation && !loadingAiExplain) {
      if (q.explanation) setAiExplanation(q.explanation);
      else {
        setLoadingAiExplain(true);
        apiRequest('/api/ocr/explain', {
          method: 'POST',
          body: JSON.stringify({
            questionText: q.text, options: q.options, correctOption: q.options[q.correctIndex],
            user1Choice: q.options[myAnswer], user2Choice: q.options[partnerAnswer]
          })
        }).then((res) => setAiExplanation(res.explanation)).finally(() => setLoadingAiExplain(false));
      }
    }
  }, [myAnswer, partnerAnswer, currentIdx, mergedQuestions]);

  const handleAddPagesToQueue = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setIsScanning(true);
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append('pages', f));
      formData.append('ownerName', currentUser.name);
      formData.append('topicName', topicQueue[activeRound] || myTopic);
      const data = await apiUpload('/api/ocr/scan-pages', formData);
      setMyQueuedQuestions((prev) => [...prev, ...(data.questions || [])].slice(0, 20));
    } catch (err) { console.error(err); } finally { setIsScanning(false); e.target.value = ''; }
  };

  const handleGenerateAiQuestions = async (requestedCount) => {
    const remaining = Math.max(0, 20 - myQueuedQuestions.length);
    if (remaining === 0 || isGeneratingAi) return;
    const count = Math.min(remaining, requestedCount || remaining);
    setAiError(null);
    setIsGeneratingAi(true);
    try {
      const data = await apiRequest('/api/ocr/generate', {
        method: 'POST',
        body: JSON.stringify({
          ownerName: currentUser.name,
          topicName: topicQueue[activeRound] || myTopic,
          count,
        }),
      });
      setMyQueuedQuestions((prev) => [...prev, ...(data.questions || [])].slice(0, 20));
    } catch (err) {
      console.error(err);
      setAiError('Sorular üretilemedi, tekrar dener misin?');
    } finally {
      setIsGeneratingAi(false);
    }
  };

    const handleSubmitQueuedQuestions = () => {
    if (myQueuedQuestions.length === 0) return;
    setMyQuestionsSubmitted(true);
    socket.emit('submit_scanned_questions', { roomId, userId: currentUser.id, questions: myQueuedQuestions });
  };

  // Şık değiştirilebilir taslak seçim
  const handleSelectOption = (idx) => {
    if (myAnswer !== null) return;
    setDraftAnswer(idx);
  };

  // "Emin misin?" onayından sonra cevabı kilitle ve gönder
  const handleConfirmAnswer = () => {
    if (draftAnswer === null || myAnswer !== null) return;
    const chosen = draftAnswer;
    setMyAnswer(chosen);
    setDraftAnswer(null);
    const q = mergedQuestions[currentIdx];
    if (q && chosen === q.correctIndex) setMyScore((s) => s + 1);
    socket.emit('submit_answer', { roomId, userId: currentUser.id, answerIndex: chosen });
  };

  useEffect(() => {
    const q = mergedQuestions[currentIdx];
    if (q && partnerAnswer !== null && partnerAnswer === q.correctIndex) setPartnerScore((s) => s + 1);
  }, [partnerAnswer]);

  const handleConfirmNext = () => {
    if (myAnswer === null || partnerAnswer === null || myNextConfirmed) return;
    setMyNextConfirmed(true);
    socket.emit('confirm_next_question', { roomId, userId: currentUser.id });
  };

  const handleFinishOrNextRound = async () => {
    if (selectedFriend?.id) {
      try {
        await apiRequest('/api/stats/record-duel', {
          method: 'POST',
          body: JSON.stringify({
            player1Id: currentUser.id, player2Id: selectedFriend.id,
            topicName: topicQueue[activeRound] || myTopic,
            player1Score: myScore, player2Score: partnerScore,
            totalQuestions: mergedQuestions.length, p1CanvasUsed: usedCanvasInRound, p2CanvasUsed: false
          })
        });
      } catch (err) { console.error(err); }
    }
    socket.emit('proceed_after_summary', { roomId });
  };

  const handleSaveToNotes = async (e) => {
    e.preventDefault();
    const q = mergedQuestions[currentIdx];
    if (!q || !customNoteDraft.trim()) return;
    const full = topicQueue[activeRound] || myTopic;
    try {
      await apiRequest('/api/notes', {
        method: 'POST',
        body: JSON.stringify({
          userId: currentUser.id, subjectGroup: full.split('-')[0].trim() || 'Genel',
          topicTitle: full, questionText: q.text, correctAnswer: q.options[q.correctIndex],
          userNote: customNoteDraft.trim(), explainedBy: partnerDisplayName
        })
      });
      setNoteSavedSuccess(true); setShowSaveNoteBox(false);
    } catch (err) { console.error(err); }
  };

  const renderTopControls = () => partnerConnBanner && (
    <div className={`max-w-4xl mx-auto mb-4 px-4 py-3 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${partnerConnBanner.status === 'disconnected' ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'}`}>
      {partnerConnBanner.status === 'disconnected' ? <WifiOff className="w-4 h-4 shrink-0" /> : <Wifi className="w-4 h-4 shrink-0" />}
      <span>{partnerConnBanner.status === 'disconnected' ? `${partnerConnBanner.userName} bağlantısı koptu. Beklemek istemiyorsan sınavdan ayrılabilirsin.` : `${partnerConnBanner.userName} tekrar bağlandı!`}</span>
    </div>
  );

  if (stage === 'invite_topics') {
    if (incomingInvite) {
      return (
        <div className="max-w-xl mx-auto bg-[#161920] border border-indigo-500 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
          <div>
            <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Canlı Çalışma Daveti</span>
            <h2 className="text-xl md:text-2xl font-bold text-white mt-1">{incomingInvite.fromUser.name} seni ortak derse davet etti!</h2>
          </div>
          <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-rose-400 shrink-0" />
            <div className="text-xs"><span className="text-slate-400 block">{incomingInvite.fromUser.name}'in Seçtiği Konu:</span><strong className="text-white text-sm">{incomingInvite.topic}</strong></div>
          </div>
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-300">Senin Konun:</label>
            <TopicSelector topics={dynamicTopics} value={myTopic} onChange={setMyTopic} />
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => {
              const id = incomingInvite.roomId;
              setRoomId(id); setSelectedFriend(incomingInvite.fromUser); setPartnerTopic(incomingInvite.topic);
              socket.emit('accept_arena_invite', { roomId: id, user: { id: currentUser.id, name: currentUser.name }, partnerTopic: myTopic });
              onClearInvite(); setStage('coin_toss');
            }} className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3.5 rounded-2xl text-xs transition">Daveti Kabul Et</button>
            <button type="button" onClick={onClearInvite} className="px-5 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-400 text-xs">Reddet</button>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-3xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div>
          <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">Canlı Eşleşme ve Müfredat Seçimi</span>
          <h2 className="text-xl md:text-2xl font-bold text-white mt-1">Ortak Çalışma Arkadaşını Davet Et</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center">{currentUser.name[0]}</div>
              <div><div className="text-sm font-bold text-white">{currentUser.name} (Sen)</div><div className="text-[11px] text-emerald-400">Çevrimiçi</div></div>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1.5">Senin Çalışmak İstediğin Konu</label>
              <TopicSelector topics={dynamicTopics} value={myTopic} onChange={setMyTopic} />
            </div>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-3">
            {!selectedFriend ? (
              <div className="flex-1 flex flex-col items-center justify-center py-4 text-center space-y-2.5">
                <button type="button" onClick={() => setShowFriendPicker(!showFriendPicker)} className="w-12 h-12 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-400 flex items-center justify-center transition"><Plus className="w-6 h-6" /></button>
                <div className="text-xs font-medium text-slate-300">Arkadaş Davet Et</div>
                {showFriendPicker && (
                  <div className="w-full pt-2 space-y-1.5 text-left">
                    {friends.map((f) => (
                      <button key={f.id} type="button" onClick={() => { setSelectedFriend(f); setShowFriendPicker(false); }} className="w-full p-2.5 rounded-xl bg-[#161920] hover:bg-slate-800 border border-slate-700 text-xs text-white flex items-center justify-between">
                        <span>{f.name}</span>
                        <span className={`text-[11px] ${onlineUserIds.includes(String(f.id)) ? 'text-emerald-400' : 'text-slate-500'}`}>{onlineUserIds.includes(String(f.id)) ? 'Çevrimiçi' : 'Çevrimdışı'}</span>
                      </button>
                    ))}
                    <button type="button" onClick={onNavigateFriends} className="w-full text-center text-[11px] text-indigo-400 hover:underline pt-1">+ Davet Kodu ile Arkadaş Ekle</button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-center space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-500 text-white font-bold flex items-center justify-center">{selectedFriend.name[0]}</div>
                    <div><div className="text-sm font-bold text-white">{selectedFriend.name}</div><div className="text-[11px] text-slate-400">{selectedFriend.exam}</div></div>
                  </div>
                  <button type="button" onClick={() => setSelectedFriend(null)} className="text-[11px] text-slate-500 hover:text-slate-300">Değiştir</button>
                </div>
              </div>
            )}
          </div>
        </div>
        {selectedFriend && (
          <button type="button" onClick={() => {
            const id = `room_${[currentUser.id, selectedFriend.id].sort().join('_')}`;
            setRoomId(id);
            socket.emit('send_arena_invite', { fromUser: { id: currentUser.id, name: currentUser.name }, toUserId: selectedFriend.id, myTopic });
            setStage('waiting_partner');
          }} className="w-full bg-gradient-to-r from-indigo-600 to-rose-500 hover:opacity-95 text-white font-semibold py-3.5 rounded-2xl flex items-center justify-center gap-2 transition">
            <Sparkles className="w-4 h-4" /><span>{selectedFriend.name}'e Canlı Ders Daveti Gönder</span>
          </button>
        )}
      </div>
    );
  }

  if (stage === 'waiting_partner') {
    return (
      <>
        {renderTopControls()}
        <div className="max-w-md mx-auto my-10 bg-[#161920] border border-slate-800 rounded-3xl p-8 text-center space-y-4">
          <Loader2 className="w-10 h-10 text-indigo-400 animate-spin mx-auto" />
          <h3 className="text-lg font-bold text-white">{selectedFriend?.name} Bekleniyor...</h3>
          <button type="button" onClick={handleLeaveRoom} className="inline-flex items-center gap-1.5 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-4 py-2 rounded-xl"><DoorOpen className="w-3.5 h-3.5" /><span>Daveti İptal Et</span></button>
        </div>
      </>
    );
  }

  if (stage === 'coin_toss') {
    return (
      <>
        {renderTopControls()}
        <div className="max-w-xl mx-auto flex justify-end mb-3">
          <button type="button" onClick={handleLeaveRoom} className="inline-flex items-center gap-1.5 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-xl"><DoorOpen className="w-3.5 h-3.5" /><span>Sınavdan Ayrıl</span></button>
        </div>
        <CoinTossModal roomId={roomId} roomData={roomData} currentUser={currentUser} partnerUser={selectedFriend} userTopic={myTopic} partnerTopic={partnerTopic} onCompleteToss={(res) => { setTopicQueue([res.firstTopic, res.secondTopic]); setActiveRound(0); setStage('upload'); }} />
      </>
    );
  }

  if (stage === 'upload') {
    const activeTopicName = topicQueue[activeRound] || myTopic;
    const partnerPlayer = roomData ? Object.values(roomData.players).find((p) => String(p.id) !== String(currentUser.id)) : null;
    const partnerQuestionCount = partnerPlayer?.questions?.length || 0;
    return (
      <>
        {renderTopControls()}
        <div className="max-w-4xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-800">
            <div>
              <span className="text-xs font-semibold text-amber-400">{activeRound + 1}. Tur Konusu</span>
              <h2 className="text-xl font-bold text-white mt-0.5">{activeTopicName}</h2>
              <p className="text-xs text-slate-400 mt-1">Toplam 20 soru olana kadar birden fazla sayfa ekleyebilirsin.</p>
            </div>
            <button type="button" onClick={handleLeaveRoom} className="inline-flex items-center gap-1.5 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3.5 py-2 rounded-xl"><DoorOpen className="w-3.5 h-3.5" /><span>Sınavdan Ayrıl</span></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between text-xs"><span className="font-bold text-white">{currentUser.name} (Sen)</span><span className="text-indigo-400 font-semibold">{myQueuedQuestions.length} / 20 Soru</span></div>
              {!myQuestionsSubmitted ? (
                <>
                  <label className="border-2 border-dashed border-slate-700 hover:border-indigo-500 rounded-2xl p-5 text-center cursor-pointer block transition">
                    {isScanning ? <Loader2 className="w-7 h-7 text-indigo-400 animate-spin mx-auto mb-2" /> : <UploadCloud className="w-7 h-7 text-indigo-400 mx-auto mb-2" />}
                    <span className="text-xs font-semibold text-white block">{isScanning ? 'Sayfalar Taranıyor...' : 'Sayfa Ekle (Çoklu Seçim)'}</span>
                    <input type="file" multiple accept="image/*" onChange={handleAddPagesToQueue} className="hidden" />
                  </label>
                  {myQueuedQuestions.length < 20 && (
                    <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-300">
                          <Sparkles className="w-3.5 h-3.5" />
                          Dosyan yok mu? Yapay Zeka üretsin
                        </span>
                        <span className="text-slate-400">Opsiyonel</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {[5, 10].map((n) => {
                          const disabled = isGeneratingAi || isScanning || (20 - myQueuedQuestions.length) < 1;
                          const labelCount = Math.min(n, 20 - myQueuedQuestions.length);
                          return (
                            <button
                              key={n}
                              type="button"
                              disabled={disabled}
                              onClick={() => handleGenerateAiQuestions(labelCount)}
                              className="flex-1 min-w-[96px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/30 disabled:opacity-50 px-3 py-2 text-[11px] font-semibold text-indigo-200 transition"
                            >
                              {isGeneratingAi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                              <span>+{labelCount} Soru</span>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          disabled={isGeneratingAi || isScanning}
                          onClick={() => handleGenerateAiQuestions(20 - myQueuedQuestions.length)}
                          className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-3 py-2 text-[11px] font-semibold text-white transition"
                        >
                          {isGeneratingAi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                          <span>{isGeneratingAi ? 'Üretiliyor...' : `Tamamla (${20 - myQueuedQuestions.length})`}</span>
                        </button>
                      </div>
                      {aiError && <p className="text-[11px] text-rose-400">{aiError}</p>}
                    </div>
                  )}
                  {myQueuedQuestions.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-emerald-400 bg-emerald-500/10 px-3 py-2 rounded-xl">
                        <span className="flex items-center gap-2"><ScanText className="w-4 h-4" />{myQueuedQuestions.length} soru toplandı</span>
                        <div className="flex items-center gap-3"><button type="button" onClick={() => setShowOcrPreview(true)} className="text-[11px] text-indigo-300 hover:underline">Düzenle / Kontrol Et</button><button type="button" onClick={() => setMyQueuedQuestions([])} className="text-[11px] text-rose-400 hover:underline">Temizle</button></div>
                      </div>
                      <button type="button" onClick={handleSubmitQueuedQuestions} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-3 rounded-xl transition">Soruları Onayla ve Havuza Gönder ({myQueuedQuestions.length})</button>
                      {showOcrPreview && <OcrPreviewModal questions={myQueuedQuestions} onChange={setMyQueuedQuestions} onClose={() => setShowOcrPreview(false)} />}
                    </div>
                  )}
                </>
              ) : (
                <div className="text-emerald-400 text-xs font-semibold flex flex-col items-center gap-1.5 py-6 border border-emerald-500/30 bg-emerald-500/5 rounded-2xl">
                  <CheckCircle2 className="w-8 h-8" /><span>{myQueuedQuestions.length} Sorun Gönderildi! {partnerDisplayName} Bekleniyor...</span>
                </div>
              )}
            </div>
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between text-xs"><span className="font-bold text-white">{partnerDisplayName}</span><span className="text-rose-400">Canlı Durum</span></div>
              <div className="border border-slate-800 rounded-2xl p-6 text-center space-y-2">
                {partnerQuestionCount > 0 ? <div className="text-emerald-400 text-xs font-semibold flex flex-col items-center gap-1.5"><CheckCircle2 className="w-8 h-8" /><span>{partnerQuestionCount} Soru Hazır!</span></div> : <div className="text-xs text-slate-400 py-3">{partnerDisplayName} sayfalarını yüklüyor...</div>}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (stage === 'ready_modal') {
    return (
      <>
        {renderTopControls()}
        <div className="max-w-lg mx-auto my-6 bg-[#161920] border border-indigo-500/40 rounded-3xl p-8 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center mx-auto"><Rocket className="w-7 h-7" /></div>
          <h2 className="text-2xl font-bold text-white">Haydi Derse! Sorular Harmanlandı</h2>
          <p className="text-sm text-slate-300">Toplam <strong>{mergedQuestions.length} soru</strong> rastgele karıştırıldı.</p>
          <button type="button" onClick={() => setStage('solving')} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3.5 rounded-2xl transition">Ortak Sınav Alanına Gir</button>
        </div>
      </>
    );
  }

  if (stage === 'round_summary') {
    const totalQ = mergedQuestions.length;
    return (
      <>
        {renderTopControls()}
        <div className="max-w-2xl mx-auto my-6 bg-[#161920] border border-indigo-500/40 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto"><Trophy className="w-7 h-7" /></div>
            <h2 className="text-2xl font-bold text-white">Ortak Çalışma Sonuç Karnesi</h2>
            <p className="text-xs text-slate-400">{topicQueue[activeRound] || myTopic} ({totalQ} Soru)</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-5 space-y-3">
              <div className="font-bold text-white">{currentUser.name} (Sen)</div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="bg-emerald-500/10 rounded-xl p-3"><div className="text-xl font-bold text-emerald-400">{myScore}</div><div className="text-[11px] text-slate-400">Doğru</div></div>
                <div className="bg-rose-500/10 rounded-xl p-3"><div className="text-xl font-bold text-rose-400">{totalQ - myScore}</div><div className="text-[11px] text-slate-400">Yanlış</div></div>
              </div>
            </div>
            <div className="bg-slate-900/90 border border-rose-500/30 rounded-2xl p-5 space-y-3">
              <div className="font-bold text-white">{partnerDisplayName}</div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="bg-emerald-500/10 rounded-xl p-3"><div className="text-xl font-bold text-emerald-400">{partnerScore}</div><div className="text-[11px] text-slate-400">Doğru</div></div>
                <div className="bg-rose-500/10 rounded-xl p-3"><div className="text-xl font-bold text-rose-400">{totalQ - partnerScore}</div><div className="text-[11px] text-slate-400">Yanlış</div></div>
              </div>
            </div>
          </div>
          <button type="button" onClick={handleFinishOrNextRound} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3.5 rounded-2xl transition">
            {summaryMeta.hasSecondRound ? `2. Tura Geç (${summaryMeta.secondTopic})` : 'Ortak Çalışmayı Bitir'}
          </button>
        </div>
      </>
    );
  }

  const currentQuestion = mergedQuestions[currentIdx];
  if (!currentQuestion) return null;

  const bothAnswered = myAnswer !== null && partnerAnswer !== null;
  const isMyCorrect = myAnswer === currentQuestion.correctIndex;
  const isPartnerCorrect = partnerAnswer === currentQuestion.correctIndex;
  const bothWrong = bothAnswered && !isMyCorrect && !isPartnerCorrect;
  const cardFeedbackStyle = bothAnswered ? (isMyCorrect ? 'bg-emerald-950/40 border-emerald-500/60' : 'bg-rose-950/40 border-rose-500/60') : 'bg-[#161920] border-slate-800';
  const optionLetters = ['A', 'B', 'C', 'D', 'E'];

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {renderTopControls()}
      <div className="bg-[#161920] border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="bg-indigo-600 text-white text-xs font-bold px-3 py-1 rounded-lg">{activeRound + 1}. Tur • Soru {currentIdx + 1} / {mergedQuestions.length}</span>
          <span className="text-xs text-slate-400">{currentQuestion.sourceOwner}</span>
        </div>

        {/* Renkli Durum Etiketleri: Doğru sayısı (X D) sadece iki taraf da bitirince görünür */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className={`px-3 py-1.5 rounded-lg border font-medium transition-colors ${myAnswer !== null ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-amber-500/10 border-amber-500/30 text-amber-300'}`}>
            {currentUser.name}: {myAnswer !== null ? 'İşaretledi' : 'Düşünüyor'}{bothAnswered ? ` (${myScore} D)` : ''}
          </span>
          <span className={`px-3 py-1.5 rounded-lg border font-medium transition-colors ${partnerAnswer !== null ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-amber-500/10 border-amber-500/30 text-amber-300'}`}>
            {partnerDisplayName}: {partnerAnswer !== null ? 'İşaretledi' : 'Düşünüyor'}{bothAnswered ? ` (${partnerScore} D)` : ''}
          </span>
          <button type="button" onClick={handleLeaveRoom} className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400 hover:text-rose-300 bg-rose-500/10 border border-rose-500/30 px-3 py-1.5 rounded-lg transition">
            <DoorOpen className="w-3.5 h-3.5" /><span>Sınavdan Ayrıl</span>
          </button>
        </div>
      </div>

      <QuestionTimerBar questionKey={`${activeRound}-${currentIdx}`} isPaused={bothAnswered} />
      <div className={`border rounded-3xl p-6 md:p-8 transition-all duration-500 ${cardFeedbackStyle}`}>
        <p className="text-sm md:text-base text-slate-100 leading-relaxed whitespace-pre-line mb-6">{currentQuestion.text}</p>
        <div className="space-y-2.5">
          {currentQuestion.options.map((opt, idx) => {
            let btnStyle = 'bg-slate-900/90 border-slate-800 hover:border-slate-700 text-slate-200';
            if (bothAnswered) {
              if (idx === currentQuestion.correctIndex) btnStyle = 'bg-emerald-600/25 border-emerald-500 text-emerald-200 font-semibold';
              else if (idx === myAnswer) btnStyle = 'bg-rose-600/25 border-rose-500 text-rose-200';
            } else if (myAnswer === idx) btnStyle = 'bg-emerald-600/20 border-emerald-500/70 text-emerald-200 font-medium';
            else if (draftAnswer === idx) btnStyle = 'bg-indigo-600/25 border-indigo-400 text-white font-medium ring-1 ring-indigo-500/40';
            return (
              <button key={idx} type="button" disabled={myAnswer !== null || bothAnswered} onClick={() => handleSelectOption(idx)} className={`w-full text-left p-3.5 rounded-xl border text-xs md:text-sm transition flex items-center justify-between ${btnStyle}`}>
                <span>{opt}</span>
                {bothAnswered && idx === currentQuestion.correctIndex && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                {bothAnswered && idx === myAnswer && idx !== currentQuestion.correctIndex && <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Şık Onay Çubuğu (Emin misin?) */}
        {myAnswer === null && draftAnswer !== null && (
          <div className="mt-4 bg-indigo-950/50 border border-indigo-500/40 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-200">
              <strong className="text-indigo-300">{optionLetters[draftAnswer] || ''}</strong> şıkkını seçtin. Emin misin?
            </span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setDraftAnswer(null)} className="text-xs text-slate-300 hover:text-white bg-slate-800 px-3.5 py-2 rounded-xl transition">Vazgeç</button>
              <button type="button" onClick={handleConfirmAnswer} className="text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-xl flex items-center gap-1.5 transition">
                <Check className="w-3.5 h-3.5" /><span>Eminim, Cevabı Onayla</span>
              </button>
            </div>
          </div>
        )}

        {bothAnswered && (
          <div className="mt-6 pt-5 border-t border-slate-700/60 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className={`text-sm font-bold ${isMyCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>{isMyCorrect ? `Harika ${currentUser.name}, doğru cevap!` : `${currentUser.name}, bu soruda takıldın.`}</div>
                <div className="text-xs text-slate-300 mt-0.5">{partnerDisplayName}: <strong className={isPartnerCorrect ? 'text-emerald-400' : 'text-rose-400'}>{isPartnerCorrect ? 'Doğru Yaptı' : 'Yanlış Yaptı'}</strong>{partnerNextConfirmed && <span className="ml-2 text-indigo-400 font-semibold">• Geçmeye hazır!</span>}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => { if (!customNoteDraft) setCustomNoteDraft(chatNotes[chatNotes.length - 1]?.text || aiExplanation || currentQuestion.explanation || ''); setShowSaveNoteBox(!showSaveNoteBox); }} className={`flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2.5 rounded-xl border transition ${noteSavedSuccess ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'}`}>
                  {noteSavedSuccess ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4 text-indigo-400" />}<span>{noteSavedSuccess ? 'Notlara Eklendi' : 'Notlarıma Kaydet'}</span>
                </button>
                <button type="button" onClick={() => { setShowCanvas(!showCanvas); setUsedCanvasInRound(true); }} className="flex items-center gap-1.5 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 px-3.5 py-2.5 rounded-xl transition">
                  <Paintbrush className="w-4 h-4" /><span>{showCanvas ? 'Tuvali Kapat' : 'Canlı Tuval Aç'}</span>
                </button>
                <button type="button" disabled={myNextConfirmed} onClick={handleConfirmNext} className={`flex items-center gap-1.5 text-xs font-semibold px-4 py-2.5 rounded-xl transition ${myNextConfirmed ? 'bg-slate-800 text-amber-300 border border-amber-500/30 cursor-wait' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}>
                  <span>{myNextConfirmed ? `${partnerDisplayName} Onayı Bekleniyor...` : currentIdx < mergedQuestions.length - 1 ? 'Hazırım • Sonraki Soru' : 'Hazırım • Sonuçları Gör'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {showSaveNoteBox && (
              <form onSubmit={handleSaveToNotes} className="bg-slate-900 border border-indigo-500/40 rounded-2xl p-4 space-y-3">
                <textarea rows={2} required value={customNoteDraft} onChange={(e) => setCustomNoteDraft(e.target.value)} placeholder="Öğrendiğin çözüm yöntemini yaz..." className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white outline-none focus:border-indigo-500" />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowSaveNoteBox(false)} className="text-xs text-slate-400 px-3 py-1.5">Vazgeç</button>
                  <button type="submit" className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-1.5 rounded-xl">Deftere Kaydet</button>
                </div>
              </form>
            )}

            {bothWrong && (
              <div className="bg-indigo-950/60 border border-indigo-500/40 rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-300"><Bot className="w-4 h-4 text-indigo-400" /><span>İkiniz de Yanlış Yaptınız — Yapay Zeka Çözüm Analizi</span></div>
                {loadingAiExplain ? <div className="flex items-center gap-2 text-xs text-slate-400 py-1"><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>Analiz ediliyor...</span></div> : <p className="text-xs md:text-sm text-slate-200 leading-relaxed">{aiExplanation}</p>}
              </div>
            )}

            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
              {chatNotes.map((n, i) => <div key={i} className="text-xs bg-slate-900 px-3 py-2 rounded-xl text-slate-200"><strong className="text-emerald-400">{n.sender}:</strong> {n.text}</div>)}
              <form onSubmit={(e) => { e.preventDefault(); if (!noteInput.trim()) return; socket.emit('send_explanation_note', { roomId, sender: currentUser.name, text: noteInput.trim() }); setNoteInput(''); }} className="flex gap-2">
                <input type="text" value={noteInput} onChange={(e) => setNoteInput(e.target.value)} placeholder={`${partnerDisplayName} için çözüm mantığını yaz...`} className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-indigo-500" />
                <button type="submit" className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5"><Send className="w-3.5 h-3.5" /><span>Gönder</span></button>
              </form>
            </div>
          </div>
        )}
        {!bothAnswered && <div className="mt-5 flex items-center justify-end gap-1.5 text-xs text-slate-500"><Lock className="w-3.5 h-3.5" /><span>İki kişi de soruyu bitirmeden sonraki soruya geçilemez</span></div>}
      </div>
      {showCanvas && (
        <div className="mt-4 space-y-4">
          <DrawingCanvas
            roomId={roomId}
            questionText={currentQuestion.text}
            questionImage={currentQuestion.imageUrl || ""}
            canDraw={!showClassroomMode || classroomSession.presenterId === currentUser?.id}
            focusMode={showClassroomMode}
          />
        </div>
      )}
      <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-2.5 text-xs">
        <span className="text-slate-300">ORTAK DERS ÇALIŞMA — Sınıf Modu (Beta)</span>
        <button
          type="button"
          onClick={() => setShowClassroomMode((v) => !v)}
          className="rounded-lg bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-500"
        >
          {showClassroomMode ? 'Sınıf Modunu Gizle' : 'Sınıf Modunu Aç'}
        </button>
      </div>
      {showClassroomMode && (
        <div className="mt-3">
          <ClassroomModePanel
            roomId={roomId}
            session={{
              ...classroomSession,
              sessionId: roomId || classroomSession.sessionId,
              topic: myTopic || classroomSession.topic,
              presenterId: classroomSession.presenterId || currentUser?.id,
            }}
            onChangeSession={setClassroomSession}
            currentUser={currentUser}
            participants={currentUser ? [currentUser] : []}
          />
        </div>
      )}
    </div>
  );
}
