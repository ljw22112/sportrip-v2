'use client';
import { useState, useEffect } from 'react';
import { loadPrefs, savePrefs, UserPrefs, DEFAULT_PREFS } from '@/lib/userPrefs';

interface Props {
  onChange?: (prefs: UserPrefs) => void;
}

const DIET_OPTIONS = [
  { value: 'none', label: '제한 없음' },
  { value: 'vegetarian', label: '채식' },
  { value: 'vegan', label: '완전채식' },
  { value: 'halal', label: '할랄' },
  { value: 'glutenfree', label: '글루텐프리' },
] as const;

const STYLE_OPTIONS = [
  { value: 'active', label: '🏃 활동적' },
  { value: 'relaxed', label: '☕ 여유롭게' },
  { value: 'cultural', label: '🏛️ 문화탐방' },
  { value: 'foodie', label: '🍜 맛집위주' },
] as const;

const ACC_OPTIONS = [
  { value: 'any', label: '상관없음' },
  { value: 'hotel', label: '호텔' },
  { value: 'motel', label: '모텔' },
  { value: 'guesthouse', label: '게스트하우스' },
  { value: 'pension', label: '펜션' },
] as const;

export function PrefsPanel({ onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<UserPrefs>(DEFAULT_PREFS);
  const [saved, setSaved] = useState(false);

  useEffect(() => { setPrefs(loadPrefs()); }, []);

  function update<K extends keyof UserPrefs>(key: K, val: UserPrefs[K]) {
    setPrefs(p => ({ ...p, [key]: val }));
    setSaved(false);
  }

  function handleSave() {
    const next = savePrefs(prefs);
    setSaved(true);
    onChange?.(next);
    setTimeout(() => setSaved(false), 2000);
  }

  const hasPrefs = prefs.diet !== 'none' || prefs.style !== 'active'
    || prefs.avoidCrowds || prefs.preferIndoor || prefs.accommodation !== 'any';

  return (
    <div className="border border-border rounded-xl overflow-hidden text-sm">
      {/* 토글 헤더 */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 bg-[#F7F7F6] hover:bg-[#EFEFED] transition-colors"
      >
        <span className="font-semibold text-ink flex items-center gap-2">
          ⚙️ 내 선호 설정
          {hasPrefs && (
            <span className="text-[11px] bg-[#1A7A54] text-white px-2 py-0.5 rounded-full font-bold">적용 중</span>
          )}
        </span>
        <svg className={`w-4 h-4 text-muted transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/>
        </svg>
      </button>

      {open && (
        <div className="px-4 py-4 bg-white space-y-4">
          {/* 식이 제한 */}
          <div>
            <div className="text-[12px] font-semibold text-muted mb-2">🍽️ 식이 제한</div>
            <div className="flex flex-wrap gap-2">
              {DIET_OPTIONS.map(o => (
                <button key={o.value}
                  onClick={() => update('diet', o.value)}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border-2 transition-all ${
                    prefs.diet === o.value
                      ? 'border-[#1A7A54] bg-[#1A7A54] text-white'
                      : 'border-border text-muted hover:border-[#1A7A54]'
                  }`}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          {/* 여행 스타일 */}
          <div>
            <div className="text-[12px] font-semibold text-muted mb-2">🎒 여행 스타일</div>
            <div className="flex flex-wrap gap-2">
              {STYLE_OPTIONS.map(o => (
                <button key={o.value}
                  onClick={() => update('style', o.value)}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border-2 transition-all ${
                    prefs.style === o.value
                      ? 'border-[#1565C0] bg-[#1565C0] text-white'
                      : 'border-border text-muted hover:border-[#1565C0]'
                  }`}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          {/* 숙박 선호 */}
          <div>
            <div className="text-[12px] font-semibold text-muted mb-2">🏨 숙박 선호</div>
            <div className="flex flex-wrap gap-2">
              {ACC_OPTIONS.map(o => (
                <button key={o.value}
                  onClick={() => update('accommodation', o.value)}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border-2 transition-all ${
                    prefs.accommodation === o.value
                      ? 'border-[#7B1FA2] bg-[#7B1FA2] text-white'
                      : 'border-border text-muted hover:border-[#7B1FA2]'
                  }`}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          {/* 체크박스 옵션 */}
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox"
                checked={prefs.avoidCrowds}
                onChange={e => update('avoidCrowds', e.target.checked)}
                className="w-4 h-4 accent-[#1A7A54] rounded"
              />
              <span className="text-[13px] text-ink">붐비는 곳 피하기</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox"
                checked={prefs.preferIndoor}
                onChange={e => update('preferIndoor', e.target.checked)}
                className="w-4 h-4 accent-[#1A7A54] rounded"
              />
              <span className="text-[13px] text-ink">실내 활동 선호</span>
            </label>
          </div>

          {/* 저장 버튼 */}
          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={handleSave}
              className="px-5 py-2 rounded-xl bg-[#1A7A54] text-white font-bold text-[13px] hover:bg-[#15603F] transition-colors"
            >
              {saved ? '✓ 저장됨' : '저장하고 적용'}
            </button>
            <span className="text-[12px] text-muted">저장 후 코스 생성 시 자동 반영됩니다</span>
          </div>
        </div>
      )}
    </div>
  );
}
