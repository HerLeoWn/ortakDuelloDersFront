/**
 * DOSYA: src/services/socket.js
 * AMAÇ: Railway Backend API isteklerini, toplu fotoğraf yüklemelerini (OCR)
 *       ve Socket.io gerçek zamanlı bağlantısını tek merkezden yönetir.
 */

import { io } from 'socket.io-client';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export const socket = io(API_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling']
});

export async function apiRequest(endpoint, options = {}) {
  const res = await fetch(`${API_URL}${endpoint}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Sunucu ile iletişimde hata oluştu.');
  return data;
}

export async function apiUpload(endpoint, formData) {
  const res = await fetch(`${API_URL}${endpoint}`, {
    method: 'POST',
    body: formData
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Dosya yükleme sırasında hata oluştu.');
  return data;
}