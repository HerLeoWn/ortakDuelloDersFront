/**
 * DOSYA: src/components/arena/CoStudyArena.jsx
 * AMAÇ: İki kullanıcının gerçek zamanlı oda kurmasını, birbirini davet etmesini,
 *       toplu soru bankası sayfalarını AI OCR ile taratmasını ve senkronize
 *       şekilde Yeşil/Kırmızı geri bildirim + canlı tuval ile soru çözmesini sağlar.
 */

import React, { useState, useEffect } from 'react';
import { socket, apiUpload } from '../../services/socket';
import CoinTossModal from './CoinTossModal';
import DrawingCanvas from './DrawingCanvas';
import {
  Plus, UserCheck, UploadCloud, Sparkles, CheckCircle2,
  XCircle, Lock, ArrowRight, Paintbrush, Send, ScanText, Rocket, Loader2
} from 'lucide-react';

const AVAILABLE_TOPICS = [
  'Türkçe - Paragraf ve Anlam Bilgisi',
  'Matematik - Temel Kavramlar',
  'Tarih - İslamiyet Öncesi ve Türk-İslam',
  'Coğrafya - Türkiye Yer Şekilleri',
  'Matematik - Problemler'
];

export default function CoStudyArena({
  currentUser,
  friends,
  onlineUserIds,
  incomingInvite,
  onClearInvite,
  onNavigateFriends
}) {
  // Akış: 'invite_topics' -> 'waiting_partner' -> 'coin_toss' -> 'upload' -> 'ready_modal' -> 'solving'
  const [stage, setStage] = useState('invite_topics');
  const [roomId, setRoomId] = useState(null);
  const [roomData, setRoomData] = useState(null);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [showFriendPicker, setShowFriendPicker] = useState(false);

  const [myTopic, setMyTopic] = useState(AVAILABLE_TOPICS[1]);
  const [partnerTopic, setPartnerTopic] = useState(AVAILABLE_TOPICS[0]);
  const [topicQueue, setTopicQueue] = useState([]);
  const [activeRound, setActiveRound] = useState(0);

  // OCR ve Yükleme
  const [isScanning, setIsScanning] = useState(false);
  const [myScannedCount, setMyScannedCount] = useState(0);

  // Sınav State
  const [mergedQuestions, setMergedQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [myAnswer, setMyAnswer] = useState(null);
  const [partnerAnswer, setPartnerAnswer] = useState(null);
  const [showCanvas, setShowCanvas] = useState(false);
  const [chatNotes, setChatNotes] = useState([]);
  const [noteInput, setNoteInput] = useState('');

  // Gelen daveti kabul etme
  useEffect(() => {
    if (incomingInvite) {
      setRoomId(incomingInvite.roomId);
      setSelectedFriend(incomingInvite.fromUser);
      setPartnerTopic(incomingInvite.topic);
    }
  }, [incomingInvite]);

  // Canlı Socket Dinleyicileri
  useEffect(() => {
    const onRoomUpdated = (room) => {
      setRoomData(room);
      const playerIds = Object.keys(room.players);
      if (playerIds.length === 2 && stage === 'waiting_partner') {
        const otherId = playerIds.find((id) => id !== String(currentUser.id));
        setPartnerTopic(room.players[otherId].topic);
        setStage('coin_toss');
      }
    };

    const onSessionReady = ({ questions }) => {
      setMergedQuestions(questions);
      setCurrentIdx(0);
      setMyAnswer(null);
      setPartnerAnswer(null);
      setStage('ready_modal');
    };

    const onAnswersUpdated = (players) => {
      const otherId = Object.keys(players).find((id) => id !== String(currentUser.id));
      if (otherId) setPartnerAnswer(players[otherId].answer);
    };

    const onMoveToQuestion = ({ currentIdx: nextIdx }) => {
      setCurrentIdx(nextIdx);
      setMyAnswer(null);
      setPartnerAnswer(null);
      setShowCanvas(false);
      setChatNotes([]);
    };

    const onStartSecondRound = ({ nextTopic, room }) => {
      setActiveRound(1);
      setRoomData(room);
      setMyScannedCount(0);
      setMyAnswer(null);
      setPartnerAnswer(null);
      setShowCanvas(false);
      setStage('upload');
    };

    const onSessionFinished = () => {
      setStage('invite_topics');
      setRoomId(null);
      setSelectedFriend(null);
      setMyScannedCount(0);
    };

    const onReceiveNote = (note) => {
      setChatNotes((prev) => [...prev, note]);
    };

    socket.on('room_updated', onRoomUpdated);
    socket.on('session_ready', onSessionReady);
    socket.on('answers_updated', onAnswersUpdated);
    socket.on('move_to_question', onMoveToQuestion);
    socket.on('start_second_round', onStartSecondRound);
    socket.on('session_finished', onSessionFinished);
    socket.on('receive_explanation_note', onReceiveNote);

    return () => {
      socket.off('room_updated', onRoomUpdated);
      socket.off('session_ready', onSessionReady);
      socket.off('answers_updated', onAnswersUpdated);
      socket.off('move_to_question', onMoveToQuestion);
      socket.off('start_second_round', onStartSecondRound);
      socket.off('session_finished', onSessionFinished);
      socket.off('receive_explanation_note', onReceiveNote);
    };
  }, [currentUser.id, stage]);

  // Davet Gönderme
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

  // Gelen Daveti Kabul Etme
  const handleAcceptIncoming = () => {
    socket.emit('accept_arena_invite', {
      roomId: incomingInvite.roomId,
      user: { id: currentUser.id, name: currentUser.name },
      partnerTopic: myTopic
    });
    onClearInvite();
    setStage('coin_toss');
  };

  // Gerçek Toplu Sayfa OCR Yükleme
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
    socket.emit('submit_answer', {
      roomId,
      userId: currentUser.id,
      answerIndex: idx
    });
  };

  const handleNextStep = () => {
    if (myAnswer === null || partnerAnswer === null) return;
    socket.emit('next_question', { roomId });
  };

  // =========================================================================
  // 1. AŞAMA: DAVET GÖNDERME (+) VEYA GELEN DAVETİ KABUL ETME
  // =========================================================================
  if (stage === 'invite_topics') {
    return (
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Eğer Eşinden Canlı Davet Geldiyse */}
        {incomingInvite && (
          <div className="bg-indigo-600/15 border border-indigo-500 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-indigo-400 uppercase">Canlı Çalışma Daveti</span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {incomingInvite.fromUser.name} seni ortak derse çağırıyor!
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Onun seçtiği konu: <strong>{incomingInvite.topic}</strong>
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={myTopic}
                onChange={(e) => setMyTopic(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
              >
                {AVAILABLE_TOPICS.map((t) => <option key={t}>{t}</option>)}
              </select>
              <button
                type="button"
                onClick={handleAcceptIncoming}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-6 py-2.5 rounded-xl text-xs transition"
              >
                Daveti Kabul Et ve Kuraya Geç
              </button>
            </div>
          </div>
        )}

        {/* Normal Oda Kurma Ekranı */}
        <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
          <div>
            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">
              Canlı Eşleşme ve Konu Seçimi
            </span>
            <h2 className="text-xl md:text-2xl font-bold text-white mt-1">
              Ortak Çalışma Arkadaşını Davet Et
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Sağdaki <strong>+</strong> butonundan çevrimiçi arkadaşını seç ve kendi çalışmak istediğin konuyu belirle.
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
                  {AVAILABLE_TOPICS.map((t) => <option key={t}>{t}</option>)}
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
                        <div className="text-[11px] text-slate-400">Davet Edilecek</div>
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
                    Davet gönderdiğinde {selectedFriend.name} kendi ekranından çalışmak istediği konuyu seçecek.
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
      </div>
    );
  }

  // =========================================================================
  // BEKLEME EKRANI: ARKADAŞIN DAVETİ KABUL ETMESİ BEKLENİYOR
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
  // 3. AŞAMA: GERÇEK TOPLU TEST SAYFASI TARAMA (AI OCR)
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
          {/* Senin Yükleme Kutun */}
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

          {/* Eşinin Canlı Durumu */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex justify-between text-xs">
              <span className="font-bold text-white">{selectedFriend?.name}</span>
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
                  {selectedFriend?.name} kendi cihazından test sayfalarını yüklüyor...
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
          Toplam <strong>{mergedQuestions.length} soru</strong> rastgele karıştırıldı. İkiniz de soruyu cevaplamadan bir sonrakine geçilemez.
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
  // 5. AŞAMA: CANLI SENKRONİZE DÜELLO + YEŞİL/KIRMIZI TON + CANLI TUVAL
  // =========================================================================
  const currentQuestion = mergedQuestions[currentIdx];
  if (!currentQuestion) return null;

  const bothAnswered = myAnswer !== null && partnerAnswer !== null;
  const isMyCorrect = myAnswer === currentQuestion.correctIndex;
  const isPartnerCorrect = partnerAnswer === currentQuestion.correctIndex;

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
            {currentUser.name}: {myAnswer !== null ? 'İşaretledi' : 'Düşünüyor'}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
            {selectedFriend?.name}: {partnerAnswer !== null ? 'İşaretledi' : 'Düşünüyor'}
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className={`text-sm font-bold ${isMyCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isMyCorrect ? `Harika ${currentUser.name}, doğru cevap!` : `${currentUser.name}, bu soruda takıldın.`}
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  {selectedFriend?.name}:{' '}
                  <strong className={isPartnerCorrect ? 'text-emerald-400' : 'text-rose-400'}>
                    {isPartnerCorrect ? 'Doğru Yaptı' : 'Yanlış Yaptı'}
                  </strong>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCanvas(!showCanvas)}
                  className="flex items-center gap-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2.5 rounded-xl transition"
                >
                  <Paintbrush className="w-4 h-4" />
                  <span>{showCanvas ? 'Tuvali Kapat' : 'Canlı Tuval Aç'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleNextStep}
                  className="flex items-center gap-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl transition"
                >
                  <span>
                    {currentIdx < mergedQuestions.length - 1
                      ? 'Sonraki Soru'
                      : activeRound === 0
                      ? '2. Tura Geç'
                      : 'Oturumu Bitir'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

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
                  placeholder="Çözüm mantığını eşine canlı yaz..."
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