/**
 * DOSYA: src/components/arena/CoStudyArena.jsx
 * AMAÇ: Çift onaylı sonraki soru geçişi, soru bazlı "Notlarıma Kaydet" desteği,
 *       canlı tuval ve oturum sonu detaylı Doğru/Yanlış Karne ekranını yönetir.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { socket, apiUpload, apiRequest } from '../../services/socket';
import CoinTossModal from './CoinTossModal';
import DrawingCanvas from './DrawingCanvas';
import {
  Plus, UploadCloud, Sparkles, CheckCircle2,
  XCircle, Lock, ArrowRight, Paintbrush, Send, ScanText,
  Rocket, Loader2, Bot, BookOpen, BookmarkPlus, Check, Trophy
} from 'lucide-react';

export default function CoStudyArena({
  currentUser,
  friends,
  onlineUserIds,
  incomingInvite,
  onClearInvite,
  onNavigateFriends
}) {
  // Akış: 'invite_topics' -> 'waiting_partner' -> 'coin_toss' -> 'upload' -> 'ready_modal' -> 'solving' -> 'round_summary'
  const [stage, setStage] = useState('invite_topics');
  const [roomId, setRoomId] = useState(null);
  const [roomData, setRoomData] = useState(null);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [showFriendPicker, setShowFriendPicker] = useState(false);

  const dynamicTopics = useMemo(() => {
    const list = new Set();
    const extractFromRoadmap = (rm) => {
      if (!Array.isArray(rm)) return;
      rm.forEach((course) => {
        if (course.subject) list.add(`${course.subject} - Genel Tekrar`);
        (course.topics || []).forEach((t) => {
          if (t.title) list.add(`${course.subject} - ${t.title}`);
        });
      });
    };

    extractFromRoadmap(currentUser.roadmap);
    if (selectedFriend?.roadmap) extractFromRoadmap(selectedFriend.roadmap);

    if (list.size === 0) {
      list.add('Türkçe - Paragraf');
      list.add('Matematik - Temel Kavramlar');
    }
    return Array.from(list);
  }, [currentUser.roadmap, selectedFriend]);

  const [myTopic, setMyTopic] = useState('');
  const [partnerTopic, setPartnerTopic] = useState('');
  const [topicQueue, setTopicQueue] = useState([]);
  const [activeRound, setActiveRound] = useState(0);

  useEffect(() => {
    if (dynamicTopics.length > 0 && !myTopic) {
      setMyTopic(dynamicTopics[0]);
    }
  }, [dynamicTopics, myTopic]);

  const [isScanning, setIsScanning] = useState(false);
  const [myScannedCount, setMyScannedCount] = useState(0);

  // Sınav & Çift Onaylı Geçiş State'leri
  const [mergedQuestions, setMergedQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [myAnswer, setMyAnswer] = useState(null);
  const [partnerAnswer, setPartnerAnswer] = useState(null);
  const [myNextConfirmed, setMyNextConfirmed] = useState(false);
  const [partnerNextConfirmed, setPartnerNextConfirmed] = useState(false);

  // Skorlar
  const [myScore, setMyScore] = useState(0);
  const [partnerScore, setPartnerScore] = useState(0);
  const [usedCanvasInRound, setUsedCanvasInRound] = useState(false);
  const [summaryMeta, setSummaryMeta] = useState({ hasSecondRound: false, secondTopic: null });

  const [showCanvas, setShowCanvas] = useState(false);
  const [chatNotes, setChatNotes] = useState([]);
  const [noteInput, setNoteInput] = useState('');

  // Notlarıma Kaydet Paneli
  const [showSaveNoteBox, setShowSaveNoteBox] = useState(false);
  const [customNoteDraft, setCustomNoteDraft] = useState('');
  const [noteSavedSuccess, setNoteSavedSuccess] = useState(false);

  // AI Çözüm Açıklaması
  const [aiExplanation, setAiExplanation] = useState('');
  const [loadingAiExplain, setLoadingAiExplain] = useState(false);

  const partnerDisplayName = selectedFriend?.name || incomingInvite?.fromUser?.name || 'Çalışma Arkadaşın';

  useEffect(() => {
    if (incomingInvite) {
      setRoomId(incomingInvite.roomId);
      setSelectedFriend(incomingInvite.fromUser);
      setPartnerTopic(incomingInvite.topic);
    }
  }, [incomingInvite]);

  useEffect(() => {
    const onRoomUpdated = (room) => {
      setRoomData(room);
      const playerIds = Object.keys(room.players);
      if (playerIds.length === 2) {
        const otherId = playerIds.find((id) => id !== String(currentUser.id));
        if (otherId) setPartnerTopic(room.players[otherId].topic);
        if (stage === 'waiting_partner') {
          setStage('coin_toss');
        }
      }
    };

    const onSessionReady = ({ questions }) => {
      setMergedQuestions(questions);
      setCurrentIdx(0);
      setMyAnswer(null);
      setPartnerAnswer(null);
      setMyNextConfirmed(false);
      setPartnerNextConfirmed(false);
      setMyScore(0);
      setPartnerScore(0);
      setUsedCanvasInRound(false);
      setAiExplanation('');
      setShowSaveNoteBox(false);
      setNoteSavedSuccess(false);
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
      setCurrentIdx(nextIdx);
      setMyAnswer(null);
      setPartnerAnswer(null);
      setMyNextConfirmed(false);
      setPartnerNextConfirmed(false);
      setShowCanvas(false);
      setChatNotes([]);
      setAiExplanation('');
      setShowSaveNoteBox(false);
      setNoteSavedSuccess(false);
    };

    const onRoundSummaryReady = (meta) => {
      setSummaryMeta(meta);
      setStage('round_summary');
    };

    const onStartSecondRound = ({ room }) => {
      setActiveRound(1);
      setRoomData(room);
      setMyScannedCount(0);
      setMyAnswer(null);
      setPartnerAnswer(null);
      setMyNextConfirmed(false);
      setPartnerNextConfirmed(false);
      setShowCanvas(false);
      setAiExplanation('');
      setStage('upload');
    };

    const onSessionFinished = () => {
      setStage('invite_topics');
      setRoomId(null);
      setSelectedFriend(null);
      setMyScannedCount(0);
      setAiExplanation('');
    };

    const onReceiveNote = (note) => {
      setChatNotes((prev) => [...prev, note]);
    };

    socket.on('room_updated', onRoomUpdated);
    socket.on('session_ready', onSessionReady);
    socket.on('answers_updated', onAnswersUpdated);
    socket.on('next_confirm_updated', onNextConfirmUpdated);
    socket.on('move_to_question', onMoveToQuestion);
    socket.on('round_summary_ready', onRoundSummaryReady);
    socket.on('start_second_round', onStartSecondRound);
    socket.on('session_finished', onSessionFinished);
    socket.on('receive_explanation_note', onReceiveNote);

    return () => {
      socket.off('room_updated', onRoomUpdated);
      socket.off('session_ready', onSessionReady);
      socket.off('answers_updated', onAnswersUpdated);
      socket.off('next_confirm_updated', onNextConfirmUpdated);
      socket.off('move_to_question', onMoveToQuestion);
      socket.off('round_summary_ready', onRoundSummaryReady);
      socket.off('start_second_round', onStartSecondRound);
      socket.off('session_finished', onSessionFinished);
      socket.off('receive_explanation_note', onReceiveNote);
    };
  }, [currentUser.id, stage]);

  // İkisi de yanlış yaptıysa otomatik AI çözüm açıklaması getir
  useEffect(() => {
    const q = mergedQuestions[currentIdx];
    if (!q || myAnswer === null || partnerAnswer === null) return;

    const bothWrong = myAnswer !== q.correctIndex && partnerAnswer !== q.correctIndex;
    if (bothWrong && !aiExplanation && !loadingAiExplain) {
      if (q.explanation) {
        setAiExplanation(q.explanation);
      } else {
        setLoadingAiExplain(true);
        apiRequest('/api/ocr/explain', {
          method: 'POST',
          body: JSON.stringify({
            questionText: q.text,
            options: q.options,
            correctOption: q.options[q.correctIndex],
            user1Choice: q.options[myAnswer],
            user2Choice: q.options[partnerAnswer]
          })
        })
          .then((res) => setAiExplanation(res.explanation))
          .finally(() => setLoadingAiExplain(false));
      }
    }
  }, [myAnswer, partnerAnswer, currentIdx, mergedQuestions]);

  const handleSendInvite = () => {
    if (!selectedFriend) return;
    const newRoomId = `room_${[currentUser.id, selectedFriend.id].sort().join('_')}`;
    setRoomId(newRoomId);
    socket.emit('send_arena_invite', {
      fromUser: { id: currentUser.id, name: currentUser.name },
      toUserId: selectedFriend.id,
      myTopic
    });
    setStage('waiting_partner');
  };

  const handleAcceptIncoming = () => {
    const inviteRoomId = incomingInvite.roomId;
    setRoomId(inviteRoomId);
    setSelectedFriend(incomingInvite.fromUser);
    setPartnerTopic(incomingInvite.topic);

    socket.emit('accept_arena_invite', {
      roomId: inviteRoomId,
      user: { id: currentUser.id, name: currentUser.name },
      partnerTopic: myTopic
    });
    onClearInvite();
    setStage('coin_toss');
  };

  const handleBulkUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setIsScanning(true);

    try {
      const formData = new FormData();
      files.forEach((file) => formData.append('pages', file));
      formData.append('ownerName', currentUser.name);
      formData.append('topicName', topicQueue[activeRound] || myTopic);

      const data = await apiUpload('/api/ocr/scan-pages', formData);
      setMyScannedCount(data.questions.length);

      socket.emit('submit_scanned_questions', {
        roomId,
        userId: currentUser.id,
        questions: data.questions
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsScanning(false);
    }
  };

  const handleSelectOption = (idx) => {
    if (myAnswer !== null) return;
    setMyAnswer(idx);
    const q = mergedQuestions[currentIdx];
    if (q && idx === q.correctIndex) {
      setMyScore((s) => s + 1);
    }
    socket.emit('submit_answer', {
      roomId,
      userId: currentUser.id,
      answerIndex: idx
    });
  };

  useEffect(() => {
    const q = mergedQuestions[currentIdx];
    if (q && partnerAnswer !== null && partnerAnswer === q.correctIndex) {
      setPartnerScore((s) => s + 1);
    }
  }, [partnerAnswer]);

  // Çift Onaylı Sonraki Soru Tıklaması
  const handleConfirmNext = () => {
    if (myAnswer === null || partnerAnswer === null || myNextConfirmed) return;
    setMyNextConfirmed(true);
    socket.emit('confirm_next_question', {
      roomId,
      userId: currentUser.id
    });
  };

  // Karne Ekranından Sonra Oturumu Bitir veya 2. Tura Geç
  const handleFinishOrNextRound = async () => {
    if (selectedFriend?.id) {
      try {
        await apiRequest('/api/stats/record-duel', {
          method: 'POST',
          body: JSON.stringify({
            player1Id: currentUser.id,
            player2Id: selectedFriend.id,
            topicName: topicQueue[activeRound] || myTopic,
            player1Score: myScore,
            player2Score: partnerScore,
            totalQuestions: mergedQuestions.length,
            p1CanvasUsed: usedCanvasInRound,
            p2CanvasUsed: false
          })
        });
      } catch (err) {
        console.error(err);
      }
    }
    socket.emit('proceed_after_summary', { roomId });
  };

  // Soruyu "Notlarım" Klasörüne Kaydet
  const handleSaveToNotes = async (e) => {
    e.preventDefault();
    const q = mergedQuestions[currentIdx];
    if (!q || !customNoteDraft.trim()) return;

    const activeTopicFull = topicQueue[activeRound] || myTopic;
    const subjectGroup = activeTopicFull.split('-')[0].trim() || 'Genel Dersler';

    try {
      await apiRequest('/api/notes', {
        method: 'POST',
        body: JSON.stringify({
          userId: currentUser.id,
          subjectGroup,
          topicTitle: activeTopicFull,
          questionText: q.text,
          correctAnswer: q.options[q.correctIndex],
          userNote: customNoteDraft.trim(),
          explainedBy: partnerDisplayName
        })
      });
      setNoteSavedSuccess(true);
      setShowSaveNoteBox(false);
    } catch (err) {
      console.error('Not kaydedilemedi:', err);
    }
  };

  // =========================================================================
  // 1. AŞAMA: DAVET ALMA VEYA YENİ DAVET GÖNDERME
  // =========================================================================
  if (stage === 'invite_topics') {
    if (incomingInvite) {
      return (
        <div className="max-w-xl mx-auto bg-[#161920] border border-indigo-500 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
          <div>
            <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">
              Canlı Çalışma Daveti Geldi
            </span>
            <h2 className="text-xl md:text-2xl font-bold text-white mt-1">
              {incomingInvite.fromUser.name} seni ortak derse davet etti!
            </h2>
          </div>

          <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-rose-400 shrink-0" />
            <div className="text-xs">
              <span className="text-slate-400 block">{incomingInvite.fromUser.name}'in Seçtiği Konu:</span>
              <strong className="text-white text-sm">{incomingInvite.topic}</strong>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-300">
              Senin Müfredatından Çalışmak İstediğin Konuyu Seç:
            </label>
            <select
              value={myTopic}
              onChange={(e) => setMyTopic(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white outline-none"
            >
              {dynamicTopics.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleAcceptIncoming}
              className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3.5 rounded-2xl text-xs transition shadow-lg"
            >
              Daveti Kabul Et ve Kuraya Geç
            </button>
            <button
              type="button"
              onClick={onClearInvite}
              className="px-5 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-400 text-xs"
            >
              Reddet
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-3xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div>
          <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">
            Canlı Eşleşme ve Müfredat Seçimi
          </span>
          <h2 className="text-xl md:text-2xl font-bold text-white mt-1">
            Ortak Çalışma Arkadaşını Davet Et
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Sağdaki <strong>+</strong> butonundan arkadaşını seç ve kendi Roadmap konularından çalışmak istediğini belirle.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center">
                {currentUser.name[0]}
              </div>
              <div>
                <div className="text-sm font-bold text-white">{currentUser.name} (Sen)</div>
                <div className="text-[11px] text-emerald-400">Çevrimiçi</div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Senin Çalışmak İstediğin Konu</label>
              <select
                value={myTopic}
                onChange={(e) => setMyTopic(e.target.value)}
                className="w-full bg-[#161920] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
              >
                {dynamicTopics.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-3">
            {!selectedFriend ? (
              <div className="flex-1 flex flex-col items-center justify-center py-4 text-center space-y-2.5">
                <button
                  type="button"
                  onClick={() => setShowFriendPicker(!showFriendPicker)}
                  className="w-12 h-12 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-400 flex items-center justify-center transition"
                >
                  <Plus className="w-6 h-6" />
                </button>
                <div className="text-xs font-medium text-slate-300">Arkadaş Davet Et</div>

                {showFriendPicker && (
                  <div className="w-full pt-2 space-y-1.5 text-left">
                    {friends.map((f) => {
                      const isOnline = onlineUserIds.includes(String(f.id));
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => { setSelectedFriend(f); setShowFriendPicker(false); }}
                          className="w-full p-2.5 rounded-xl bg-[#161920] hover:bg-slate-800 border border-slate-700 text-xs text-white flex items-center justify-between"
                        >
                          <span>{f.name}</span>
                          <span className={`text-[11px] ${isOnline ? 'text-emerald-400' : 'text-slate-500'}`}>
                            {isOnline ? 'Çevrimiçi' : 'Çevrimdışı'}
                          </span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={onNavigateFriends}
                      className="w-full text-center text-[11px] text-indigo-400 hover:underline pt-1"
                    >
                      + Davet Kodu ile Yeni Arkadaş Ekle
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-center space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-500 text-white font-bold flex items-center justify-center">
                      {selectedFriend.name[0]}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{selectedFriend.name}</div>
                      <div className="text-[11px] text-slate-400">{selectedFriend.exam}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedFriend(null)}
                    className="text-[11px] text-slate-500 hover:text-slate-300"
                  >
                    Değiştir
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  Davet gönderdiğinde {selectedFriend.name} kendi müfredatından konusunu seçecek ve ikiniz de birbirinizin konusunu göreceksiniz.
                </p>
              </div>
            )}
          </div>
        </div>

        {selectedFriend && (
          <button
            type="button"
            onClick={handleSendInvite}
            className="w-full bg-gradient-to-r from-indigo-600 to-rose-500 hover:opacity-95 text-white font-semibold py-3.5 rounded-2xl flex items-center justify-center gap-2 shadow-lg transition"
          >
            <Sparkles className="w-4 h-4" />
            <span>{selectedFriend.name}'e Canlı Ders Daveti Gönder</span>
          </button>
        )}
      </div>
    );
  }

  // =========================================================================
  // BEKLEME EKRANI
  // =========================================================================
  if (stage === 'waiting_partner') {
    return (
      <div className="max-w-md mx-auto my-10 bg-[#161920] border border-slate-800 rounded-3xl p-8 text-center space-y-4">
        <Loader2 className="w-10 h-10 text-indigo-400 animate-spin mx-auto" />
        <h3 className="text-lg font-bold text-white">{selectedFriend?.name} Bekleniyor...</h3>
        <p className="text-xs text-slate-400">
          Davet gönderildi. {selectedFriend?.name} kendi cihazından konuyu seçip kabul ettiğinde Yazı-Tura ekranı otomatik açılacak.
        </p>
      </div>
    );
  }

  // =========================================================================
  // 2. AŞAMA: CANLI YAZI - TURA KURASI
  // =========================================================================
  if (stage === 'coin_toss') {
    return (
      <CoinTossModal
        roomId={roomId}
        roomData={roomData}
        currentUser={currentUser}
        partnerUser={selectedFriend}
        userTopic={myTopic}
        partnerTopic={partnerTopic}
        onCompleteToss={(res) => {
          setTopicQueue([res.firstTopic, res.secondTopic]);
          setActiveRound(0);
          setStage('upload');
        }}
      />
    );
  }

  // =========================================================================
  // 3. AŞAMA: TOPLU TEST SAYFASI TARAMA (AI OCR)
  // =========================================================================
  if (stage === 'upload') {
    const activeTopicName = topicQueue[activeRound] || myTopic;
    const partnerPlayer = roomData
      ? Object.values(roomData.players).find((p) => String(p.id) !== String(currentUser.id))
      : null;
    const partnerQuestionCount = partnerPlayer?.questions?.length || 0;

    return (
      <div className="max-w-4xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-800">
          <div>
            <span className="text-xs font-semibold text-amber-400">{activeRound + 1}. Tur Konusu</span>
            <h2 className="text-xl font-bold text-white mt-0.5">{activeTopicName}</h2>
            <p className="text-xs text-slate-400 mt-1">
              Test sayfalarının fotoğrafını toplu yükleyin; yapay zeka soruları tarayıp ikiniz için rastgele harmanlasın.
            </p>
          </div>
          {topicQueue[1] && (
            <div className="text-xs bg-slate-900 border border-slate-800 px-3.5 py-2 rounded-xl text-slate-400">
              Sıradaki 2. Tur: <strong className="text-slate-200">{topicQueue[1]}</strong>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex justify-between text-xs">
              <span className="font-bold text-white">{currentUser.name} (Sen)</span>
              <span className="text-indigo-400">Soru Bankası Tarama</span>
            </div>

            <label className="border-2 border-dashed border-slate-700 hover:border-indigo-500 rounded-2xl p-6 text-center cursor-pointer block transition">
              {isScanning ? (
                <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mx-auto mb-2" />
              ) : (
                <UploadCloud className="w-8 h-8 text-indigo-400 mx-auto mb-2" />
              )}
              <span className="text-xs font-semibold text-white block">
                {isScanning ? 'Sayfalar Yapay Zeka ile Taranıyor...' : 'Test Sayfalarını Toplu Yükle'}
              </span>
              <input type="file" multiple accept="image/*" onChange={handleBulkUpload} className="hidden" />
            </label>

            {myScannedCount > 0 && (
              <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-2 rounded-xl">
                <ScanText className="w-4 h-4" />
                <span>{myScannedCount} soru başarıyla tarandı ve havuza eklendi!</span>
              </div>
            )}
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex justify-between text-xs">
              <span className="font-bold text-white">{partnerDisplayName}</span>
              <span className="text-rose-400">Canlı Durum</span>
            </div>

            <div className="border border-slate-800 rounded-2xl p-6 text-center space-y-2">
              {partnerQuestionCount > 0 ? (
                <div className="text-emerald-400 text-xs font-semibold flex flex-col items-center gap-1.5">
                  <CheckCircle2 className="w-8 h-8" />
                  <span>{partnerQuestionCount} Soru Tarandı ve Hazır!</span>
                </div>
              ) : (
                <div className="text-xs text-slate-400 py-3">
                  {partnerDisplayName} kendi cihazından test sayfalarını yüklüyor...
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. AŞAMA: "HAYDİ DERSE!" UYARI PANELİ
  // =========================================================================
  if (stage === 'ready_modal') {
    return (
      <div className="max-w-lg mx-auto my-6 bg-[#161920] border border-indigo-500/40 rounded-3xl p-8 text-center space-y-5 shadow-2xl">
        <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center mx-auto">
          <Rocket className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-bold text-white">Haydi Derse! Sorular Harmanlandı</h2>
        <p className="text-sm text-slate-300">
          Toplam <strong>{mergedQuestions.length} soru</strong> rastgele karıştırıldı. İkiniz de soruyu cevaplamadan ve onaylamadan bir sonrakine geçilemez.
        </p>
        <button
          type="button"
          onClick={() => setStage('solving')}
          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3.5 rounded-2xl transition"
        >
          Ortak Sınav Alanına Gir
        </button>
      </div>
    );
  }

  // =========================================================================
  // 5. AŞAMA: OTURUM SONU DETAYLI DOĞRU / YANLIŞ KARNE ÖZETİ
  // =========================================================================
  if (stage === 'round_summary') {
    const totalQ = mergedQuestions.length;
    const myWrong = totalQ - myScore;
    const partnerWrong = totalQ - partnerScore;

    return (
      <div className="max-w-2xl mx-auto my-6 bg-[#161920] border border-indigo-500/40 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto">
            <Trophy className="w-7 h-7" />
          </div>
          <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">
            {activeRound + 1}. Tur Tamamlandı
          </span>
          <h2 className="text-2xl font-bold text-white">Ortak Çalışma Sonuç Karnesi</h2>
          <p className="text-xs text-slate-400">
            Konu: <strong className="text-slate-200">{topicQueue[activeRound] || myTopic}</strong> ({totalQ} Soru)
          </p>
        </div>

        {/* İki Kişinin Detaylı Doğru / Yanlış Karşılaştırması */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-5 space-y-3">
            <div className="font-bold text-white text-base">{currentUser.name} (Sen)</div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">
                <div className="text-xl font-bold text-emerald-400">{myScore}</div>
                <div className="text-[11px] text-slate-400">Doğru</div>
              </div>
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3">
                <div className="text-xl font-bold text-rose-400">{myWrong}</div>
                <div className="text-[11px] text-slate-400">Yanlış</div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/90 border border-rose-500/30 rounded-2xl p-5 space-y-3">
            <div className="font-bold text-white text-base">{partnerDisplayName}</div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">
                <div className="text-xl font-bold text-emerald-400">{partnerScore}</div>
                <div className="text-[11px] text-slate-400">Doğru</div>
              </div>
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3">
                <div className="text-xl font-bold text-rose-400">{partnerWrong}</div>
                <div className="text-[11px] text-slate-400">Yanlış</div>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleFinishOrNextRound}
          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3.5 rounded-2xl transition shadow-lg"
        >
          {summaryMeta.hasSecondRound
            ? `2. Tura Geç (${summaryMeta.secondTopic})`
            : 'Ortak Çalışmayı Bitir ve Ana Ekrana Dön'}
        </button>
      </div>
    );
  }

  // =========================================================================
  // 6. AŞAMA: CANLI SENKRONİZE DÜELLO + ÇİFT ONAYLI GEÇİŞ + NOTLARIMA KAYDET
  // =========================================================================
  const currentQuestion = mergedQuestions[currentIdx];
  if (!currentQuestion) return null;

  const bothAnswered = myAnswer !== null && partnerAnswer !== null;
  const isMyCorrect = myAnswer === currentQuestion.correctIndex;
  const isPartnerCorrect = partnerAnswer === currentQuestion.correctIndex;
  const bothWrong = bothAnswered && !isMyCorrect && !isPartnerCorrect;

  let cardFeedbackStyle = 'bg-[#161920] border-slate-800';
  if (bothAnswered) {
    cardFeedbackStyle = isMyCorrect
      ? 'bg-emerald-950/40 border-emerald-500/60'
      : 'bg-rose-950/40 border-rose-500/60';
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="bg-[#161920] border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="bg-indigo-600 text-white text-xs font-bold px-3 py-1 rounded-lg">
            {activeRound + 1}. Tur • Soru {currentIdx + 1} / {mergedQuestions.length}
          </span>
          <span className="text-xs text-slate-400">{currentQuestion.sourceOwner}</span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
            {currentUser.name}: {myAnswer !== null ? `İşaretledi (${myScore} D)` : `Düşünüyor (${myScore} D)`}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
            {partnerDisplayName}: {partnerAnswer !== null ? `İşaretledi (${partnerScore} D)` : `Düşünüyor (${partnerScore} D)`}
          </span>
        </div>
      </div>

      <div className={`border rounded-3xl p-6 md:p-8 transition-all duration-500 ${cardFeedbackStyle}`}>
        <p className="text-sm md:text-base text-slate-100 leading-relaxed whitespace-pre-line mb-6">
          {currentQuestion.text}
        </p>

        <div className="space-y-2.5">
          {currentQuestion.options.map((opt, idx) => {
            let btnStyle = 'bg-slate-900/90 border-slate-800 hover:border-slate-700 text-slate-200';
            if (bothAnswered) {
              if (idx === currentQuestion.correctIndex) {
                btnStyle = 'bg-emerald-600/25 border-emerald-500 text-emerald-200 font-semibold';
              } else if (idx === myAnswer && idx !== currentQuestion.correctIndex) {
                btnStyle = 'bg-rose-600/25 border-rose-500 text-rose-200';
              }
            } else if (myAnswer === idx) {
              btnStyle = 'bg-indigo-600/25 border-indigo-500 text-white font-medium';
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={bothAnswered}
                onClick={() => handleSelectOption(idx)}
                className={`w-full text-left p-3.5 rounded-xl border text-xs md:text-sm transition flex items-center justify-between ${btnStyle}`}
              >
                <span>{opt}</span>
                {bothAnswered && idx === currentQuestion.correctIndex && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                {bothAnswered && idx === myAnswer && idx !== currentQuestion.correctIndex && (
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {bothAnswered && (
          <div className="mt-6 pt-5 border-t border-slate-700/60 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className={`text-sm font-bold ${isMyCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isMyCorrect ? `Harika ${currentUser.name}, doğru cevap!` : `${currentUser.name}, bu soruda takıldın.`}
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  {partnerDisplayName}:{' '}
                  <strong className={isPartnerCorrect ? 'text-emerald-400' : 'text-rose-400'}>
                    {isPartnerCorrect ? 'Doğru Yaptı' : 'Yanlış Yaptı'}
                  </strong>
                  {partnerNextConfirmed && (
                    <span className="ml-2 text-indigo-400 font-semibold">
                      • {partnerDisplayName} geçmeye hazır!
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Notlarıma Kaydet Butonu */}
                <button
                  type="button"
                  onClick={() => {
                    if (!customNoteDraft) {
                      const lastPartnerMsg = chatNotes[chatNotes.length - 1]?.text;
                      setCustomNoteDraft(lastPartnerMsg || aiExplanation || currentQuestion.explanation || '');
                    }
                    setShowSaveNoteBox(!showSaveNoteBox);
                  }}
                  className={`flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2.5 rounded-xl border transition ${
                    noteSavedSuccess
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                  }`}
                >
                  {noteSavedSuccess ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4 text-indigo-400" />}
                  <span>{noteSavedSuccess ? 'Notlara Eklendi' : 'Notlarıma Kaydet'}</span>
                </button>

                {/* Canlı Tuval Butonu */}
                <button
                  type="button"
                  onClick={() => {
                    setShowCanvas(!showCanvas);
                    setUsedCanvasInRound(true);
                  }}
                  className="flex items-center gap-1.5 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 px-3.5 py-2.5 rounded-xl transition"
                >
                  <Paintbrush className="w-4 h-4" />
                  <span>{showCanvas ? 'Tuvali Kapat' : 'Canlı Tuval Aç'}</span>
                </button>

                {/* Çift Onaylı Sonraki Soru Butonu */}
                <button
                  type="button"
                  disabled={myNextConfirmed}
                  onClick={handleConfirmNext}
                  className={`flex items-center gap-1.5 text-xs font-semibold px-4 py-2.5 rounded-xl transition ${
                    myNextConfirmed
                      ? 'bg-slate-800 text-amber-300 border border-amber-500/30 cursor-wait'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  }`}
                >
                  <span>
                    {myNextConfirmed
                      ? `${partnerDisplayName} Onayı Bekleniyor...`
                      : currentIdx < mergedQuestions.length - 1
                      ? 'Hazırım • Sonraki Soru'
                      : 'Hazırım • Sonuçları Gör'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Notlarıma Kaydet Formu */}
            {showSaveNoteBox && (
              <form
                onSubmit={handleSaveToNotes}
                className="bg-slate-900 border border-indigo-500/40 rounded-2xl p-4 space-y-3"
              >
                <div className="text-xs font-semibold text-indigo-300">
                  Bu Soruyu “Notlarım” Klasörüne Ekle ({(topicQueue[activeRound] || myTopic).split('-')[0].trim()})
                </div>
                <textarea
                  rows={2}
                  required
                  value={customNoteDraft}
                  onChange={(e) => setCustomNoteDraft(e.target.value)}
                  placeholder="Öğrendiğin çözüm yöntemini veya püf noktasını yaz..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white outline-none focus:border-indigo-500"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSaveNoteBox(false)}
                    className="text-xs text-slate-400 hover:text-white px-3 py-1.5"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-1.5 rounded-xl"
                  >
                    Deftere Kaydet
                  </button>
                </div>
              </form>
            )}

            {/* İkisi de Yanlış Yaptıysa AI Çözüm Analizi */}
            {bothWrong && (
              <div className="bg-indigo-950/60 border border-indigo-500/40 rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-300">
                  <Bot className="w-4 h-4 text-indigo-400" />
                  <span>İkiniz de Yanlış Yaptınız — Yapay Zeka Çözüm Analizi</span>
                </div>
                {loadingAiExplain ? (
                  <div className="flex items-center gap-2 text-xs text-slate-400 py-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Soru analiz ediliyor...</span>
                  </div>
                ) : (
                  <p className="text-xs md:text-sm text-slate-200 leading-relaxed">
                    {aiExplanation}
                  </p>
                )}
              </div>
            )}

            {/* Canlı Açıklama Mesajları */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
              {chatNotes.map((n, i) => (
                <div key={i} className="text-xs bg-slate-900 px-3 py-2 rounded-xl text-slate-200">
                  <strong className="text-emerald-400">{n.sender}:</strong> {n.text}
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!noteInput.trim()) return;
                  socket.emit('send_explanation_note', {
                    roomId,
                    sender: currentUser.name,
                    text: noteInput.trim()
                  });
                  setNoteInput('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder={`${partnerDisplayName} için çözüm mantığını yaz...`}
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Gönder</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {!bothAnswered && (
          <div className="mt-5 flex items-center justify-end gap-1.5 text-xs text-slate-500">
            <Lock className="w-3.5 h-3.5" />
            <span>İki kişi de soruyu bitirmeden sonraki soruya geçilemez</span>
          </div>
        )}
      </div>

      {showCanvas && <DrawingCanvas roomId={roomId} />}
    </div>
  );
}