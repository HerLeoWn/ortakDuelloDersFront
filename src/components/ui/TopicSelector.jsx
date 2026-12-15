/**
 * DOSYA: src/components/ui/TopicSelector.jsx
 * AMAÇ: Tarayıcının varsayılan <select> menüsü yerine koyu temaya tam uyumlu,
 *       canlı arama yapılabilen ve konuları ders başlıkları altında gruplandıran
 *       özel açılır seçim bileşenidir.
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Search, Check, BookOpen, X } from 'lucide-react';

export default function TopicSelector({ topics = [], value, onChange, placeholder = 'Konu seç...' }) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Dışarı tıklandığında menüyü kapat
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Açıldığında arama kutusuna otomatik odaklan
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setSearch('');
    }
  }, [isOpen]);

  // Konuları ders adına göre gruplandır ve arama filtresi uygula
  const groupedTopics = useMemo(() => {
    const query = search.toLowerCase().trim();
    const filtered = topics.filter((t) => t.toLowerCase().includes(query));

    return filtered.reduce((acc, item) => {
      const parts = item.split(' - ');
      const groupName = parts.length > 1 ? parts[0].trim() : 'Genel Konular';
      if (!acc[groupName]) acc[groupName] = [];
      acc[groupName].push(item);
      return acc;
    }, {});
  }, [topics, search]);

  const groupKeys = Object.keys(groupedTopics);

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Tetikleyici Buton */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 bg-[#161920] hover:bg-slate-900 border rounded-xl px-3.5 py-2.5 text-left text-xs md:text-sm transition ${
          isOpen ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-slate-700/80'
        }`}
      >
        <span className={`truncate font-medium ${value ? 'text-white' : 'text-slate-400'}`}>
          {value || placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-indigo-400' : ''
          }`}
        />
      </button>

      {/* Özel Açılır Menü Paneli */}
      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 z-50 bg-[#161920] border border-slate-700/90 rounded-2xl shadow-2xl shadow-black/70 overflow-hidden">
          {/* Canlı Arama Çubuğu */}
          <div className="p-2.5 border-b border-slate-800 bg-slate-950/60 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ders veya konu ara (Örn: Paragraf, Üslü)..."
              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="text-slate-500 hover:text-slate-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Gruplandırılmış Konu Listesi (Özel İnce Scrollbar) */}
          <div className="max-h-64 overflow-y-auto p-1.5 space-y-2 custom-scrollbar">
            {groupKeys.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                Aramanızla eşleşen konu bulunamadı.
              </div>
            ) : (
              groupKeys.map((group) => (
                <div key={group} className="space-y-0.5">
                  <div className="px-2.5 py-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/5 rounded-lg">
                    <BookOpen className="w-3 h-3" />
                    <span>{group}</span>
                  </div>

                  {groupedTopics[group].map((topicItem) => {
                    const isSelected = topicItem === value;
                    const displayLabel = topicItem.includes(' - ')
                      ? topicItem.split(' - ').slice(1).join(' - ')
                      : topicItem;

                    return (
                      <button
                        key={topicItem}
                        type="button"
                        onClick={() => {
                          onChange(topicItem);
                          setIsOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs text-left transition ${
                          isSelected
                            ? 'bg-indigo-600/20 text-indigo-300 font-semibold'
                            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                        }`}
                      >
                        <span className="truncate">{displayLabel}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}