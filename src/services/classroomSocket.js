import { socket } from './socket';

export const CLASSROOM_EVENTS = {
  JOIN: 'classroom:join',
  STATE_SYNC: 'classroom:state_sync',
  PREPOOL_ADD: 'classroom:prepool_add',
  QUESTION_SUBMIT: 'classroom:question_submit',
  GROUP_QUESTIONS: 'classroom:group_questions',
  MIC_GRANT: 'classroom:mic_grant',
  MIC_REVOKE: 'classroom:mic_revoke',
  ACK_UNDERSTOOD: 'classroom:ack_understood',
  LATER_RESOLVE: 'classroom:later_resolve',
  QUIZ_APPROVE: 'classroom:quiz_approve',
  PHASE_CHANGE: 'classroom:phase_change',
};

export function emitClassroomEvent(eventName, payload) {
  if (!socket || !socket.connected) return false;
  socket.emit(eventName, payload);
  return true;
}

export function bindClassroomListeners(handlers = {}) {
  const entries = Object.entries(handlers);
  for (const [eventName, fn] of entries) {
    if (typeof fn === 'function') {
      socket.on(eventName, fn);
    }
  }
  return () => {
    for (const [eventName, fn] of entries) {
      if (typeof fn === 'function') {
        socket.off(eventName, fn);
      }
    }
  };
}
