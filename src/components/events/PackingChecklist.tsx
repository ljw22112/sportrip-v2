'use client';
import { useState } from 'react';
import { Luggage, ChevronDown, ChevronUp, Sparkles, CheckCircle2, Circle, AlertCircle } from 'lucide-react';

interface CheckItem {
  name: string; importance: 'essential' | 'recommended' | 'optional'; note?: string;
}
interface Category { name: string; emoji: string; items: CheckItem[] }
interface Checklist {
  title: string; summary: string; categories: Category[];
  weather_tips?: string[]; sport_special?: string;
}

type RoleType      = 'player' | 'cheerer' | 'audience' | 'traveler';
type CompanionType = 'solo' | 'couple' | 'family' | 'group';

interface Props {
  sport: string; region: string; date: string; lat: number; lng: number;
}

const IMPORTANCE_STYLE = {
  essential:   { label: '필수', color: '#D32F2F', bg: '#FFEBEE' },
  recommended: { label: '추천', color: '#1565C0', bg: '#EAF4FF' },
  optional:    { label: '선택', color: '#666',    bg: '#F5F5F5' },
};

export function PackingChecklist({ sport, region, date, lat, lng }: Props) {
  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');
  const [expanded,  setExpanded]  = useState(true);
  const [role,      setRole]      = useState<RoleType>('audience');
  const [companion, setCompanion] = useState<CompanionType>('couple');
  const [headcount, setHeadcount] = useState(2);
  const [nights,    setNights]    = useState(1);
  const [checked,   setChecked]   = useState<Set<string>>(new Set());
  const [openCat,   setOpenCat]   = useState<number | null>(null);

  const generate = async () => {
    setLoading(true); setError(''); setChecked(new Set());
    try {
      const weatherRes = await fetch(`/api/weather?lat=${lat}&lng=${lng}&date=${date}`)
        .then(r => r.json()).catch(() => null);
      const weather = weatherRes?.forecasts?.find((f: any) => f.label === '당일') || null;

      const res = await fetch('/api/ai-checklist', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sport, role, companion, headcount, nights, weather, region }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      setChecklist(data.checklist);
      setOpenCat(0);
    } catch { setError('체크리스트 생성 중 오류가 발생했어요. 다시 시도해주세요.'); }
    finally { setLoading(false); }
  };

  const toggleCheck = (key: string) => {
    setChecked(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const totalItems   = checklist?.categories.reduce((s, c) => s + c.items.length, 0) || 0;
  const essentialCnt = checklist?.categories.reduce((s, c) => s + c.items.filter(i => i.importance === 'essential').length, 0) || 0;
  const checkedEssential = checklist?.categories.reduce((s, cat) =>
    s + cat.items.filter(it => it.importance === 'essential' && checked.has(`${cat.name}-${it.name}`)).length, 0) || 0;

  return (
    <div className="mb-8">
      {/* 헤더 */}
      <button onClick={() => setExpanded(v => !v)}
        className="flex items-center gap-2 mb-2 w-full text-left">
        <div className="flex items-center gap-1.5 bg-[#7B1FA2] text-white text-[13px] font-bold px-3 py-1.5 rounded-full">
          <Luggage className="w-3.5 h-3.5"/> AI 짐 체크리스트
        </div>
        <span className="text-[11px] text-muted">종목·역할·날씨 맞춤 준비물</span>
        {expanded ? <ChevronUp className="w-4 h-4 text-muted ml-auto"/> : <ChevronDown className="w-4 h-4 text-muted ml-auto"/>}
      </button>

      {expanded && (
        <div>
          {/* 설정 패널 */}
          {!checklist && (
            <div className="bg-white border border-border rounded-2xl p-4 space-y-3">
              {/* 역할 */}
              <div>
                <div className="text-[12px] font-bold text-ink mb-1.5">역할</div>
                <div className="flex gap-2">
                  {([
                    { key: 'player', icon: '🏅', label: '선수' },
                    { key: 'cheerer', icon: '📣', label: '응원단' },
                    { key: 'audience', icon: '👀', label: '관람객' },
                    { key: 'traveler', icon: '🗺️', label: '여행객' },
                  ] as { key: RoleType; icon: string; label: string }[]).map(r => (
                    <button key={r.key} onClick={() => setRole(r.key)}
                      className={`flex-1 flex flex-col items-center py-2 rounded-xl border-2 transition-all text-[11px] font-semibold
                        ${role === r.key ? 'border-[#7B1FA2] bg-[#F3E5F5] text-[#7B1FA2]' : 'border-border text-muted hover:border-[#7B1FA2]'}`}>
                      <span className="text-base">{r.icon}</span>{r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 숙박일 + 동행 */}
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-bold text-ink">숙박</span>
                  <button onClick={() => setNights(n => Math.max(0, n - 1))}
                    className="w-6 h-6 rounded-full border border-border text-[14px] font-bold text-muted hover:border-[#7B1FA2]">-</button>
                  <span className="text-[14px] font-bold w-6 text-center">{nights}</span>
                  <button onClick={() => setNights(n => Math.min(7, n + 1))}
                    className="w-6 h-6 rounded-full border border-border text-[14px] font-bold text-muted hover:border-[#7B1FA2]">+</button>
                  <span className="text-[12px] text-muted">박</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-bold text-ink">동행</span>
                  {(['solo','couple','family','group'] as CompanionType[]).map(c => (
                    <button key={c} onClick={() => setCompanion(c)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all
                        ${companion === c ? 'border-[#7B1FA2] bg-[#F3E5F5] text-[#7B1FA2]' : 'border-border text-muted'}`}>
                      {c === 'solo' ? '혼자' : c === 'couple' ? '2인' : c === 'family' ? '가족' : '단체'}
                    </button>
                  ))}
                </div>
              </div>

              <button onClick={generate} disabled={loading}
                className={`w-full py-3.5 rounded-xl flex items-center justify-center gap-2 font-bold transition-all
                  ${loading ? 'bg-[#F3E5F5] cursor-wait' : 'bg-[#7B1FA2] text-white hover:opacity-90'}`}>
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-[#7B1FA2] border-t-transparent rounded-full animate-spin"/>
                    <span className="text-[13px] text-[#7B1FA2]">체크리스트 생성 중...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4"/>
                    <span className="text-[14px]">AI 짐 체크리스트 생성</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* 결과 */}
          {checklist && (
            <div>
              {/* 요약 헤더 */}
              <div className="bg-[#7B1FA2] text-white rounded-2xl px-4 py-3 mb-3">
                <div className="text-[11px] text-purple-200 mb-0.5">🧳 {sport} · {region}</div>
                <div className="text-[15px] font-extrabold mb-1">{checklist.title}</div>
                <div className="text-[12px] text-purple-100">{checklist.summary}</div>
              </div>

              {/* 진행률 */}
              <div className="bg-white border border-border rounded-xl px-4 py-3 mb-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[12px] font-bold text-ink">필수 항목 준비 현황</span>
                  <span className="text-[12px] font-bold text-[#D32F2F]">{checkedEssential}/{essentialCnt}</span>
                </div>
                <div className="w-full bg-[#eee] rounded-full h-2">
                  <div className="bg-[#D32F2F] h-2 rounded-full transition-all duration-300"
                    style={{ width: essentialCnt ? `${(checkedEssential / essentialCnt) * 100}%` : '0%' }}/>
                </div>
                <div className="mt-1 text-[11px] text-muted text-right">
                  전체 {checked.size}/{totalItems}개 완료
                </div>
              </div>

              {/* 종목 특별사항 */}
              {checklist.sport_special && (
                <div className="flex items-start gap-2 bg-[#F3E5F5] border border-[#CE93D8] rounded-xl px-3 py-2 mb-3">
                  <AlertCircle className="w-4 h-4 text-[#7B1FA2] flex-shrink-0 mt-0.5"/>
                  <span className="text-[12px] text-[#7B1FA2] font-semibold">{checklist.sport_special}</span>
                </div>
              )}

              {/* 날씨 팁 */}
              {checklist.weather_tips && checklist.weather_tips.length > 0 && (
                <div className="bg-[#EAF4FF] border border-[#BBDEFB] rounded-xl px-3 py-2.5 mb-3">
                  <div className="text-[11px] font-bold text-[#1565C0] mb-1">🌤 날씨 준비 팁</div>
                  {checklist.weather_tips.map((tip, i) => (
                    <div key={i} className="text-[12px] text-[#1565C0]">· {tip}</div>
                  ))}
                </div>
              )}

              {/* 카테고리별 아코디언 */}
              <div className="space-y-2">
                {checklist.categories.map((cat, ci) => {
                  const catChecked = cat.items.filter(it => checked.has(`${cat.name}-${it.name}`)).length;
                  return (
                    <div key={ci} className="border border-border rounded-xl overflow-hidden">
                      <button onClick={() => setOpenCat(openCat === ci ? null : ci)}
                        className="w-full flex items-center justify-between px-4 py-3 bg-[#FAFAFA] text-left">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{cat.emoji}</span>
                          <span className="text-[13px] font-bold text-ink">{cat.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-muted">{catChecked}/{cat.items.length}</span>
                          {catChecked === cat.items.length && (
                            <CheckCircle2 className="w-4 h-4 text-[#1A7A54]"/>
                          )}
                          {openCat === ci
                            ? <ChevronUp className="w-4 h-4 text-muted"/>
                            : <ChevronDown className="w-4 h-4 text-muted"/>}
                        </div>
                      </button>

                      {openCat === ci && (
                        <div className="px-4 py-2 space-y-1">
                          {cat.items.map((item, ii) => {
                            const key    = `${cat.name}-${item.name}`;
                            const done   = checked.has(key);
                            const style  = IMPORTANCE_STYLE[item.importance];
                            return (
                              <button key={ii} onClick={() => toggleCheck(key)}
                                className={`w-full flex items-center gap-3 px-2 py-2 rounded-xl transition-all text-left
                                  ${done ? 'bg-[#F0FFF8]' : 'hover:bg-[#FAFAFA]'}`}>
                                {done
                                  ? <CheckCircle2 className="w-5 h-5 text-[#1A7A54] flex-shrink-0"/>
                                  : <Circle className="w-5 h-5 text-[#CCC] flex-shrink-0"/>}
                                <div className="flex-1">
                                  <div className={`text-[13px] font-semibold ${done ? 'line-through text-muted' : 'text-ink'}`}>
                                    {item.name}
                                  </div>
                                  {item.note && (
                                    <div className="text-[11px] text-muted">{item.note}</div>
                                  )}
                                </div>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0"
                                  style={{ color: style.color, background: style.bg }}>
                                  {style.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <button onClick={() => { setChecklist(null); setChecked(new Set()); }}
                className="flex items-center gap-1.5 text-[12px] text-muted hover:text-[#7B1FA2] transition-colors mt-3">
                <Sparkles className="w-3.5 h-3.5"/> 다시 생성
              </button>
            </div>
          )}

          {error && <div className="text-[13px] text-red-500 mt-2">{error}</div>}
        </div>
      )}
    </div>
  );
}
