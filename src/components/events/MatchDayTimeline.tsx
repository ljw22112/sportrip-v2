'use client';
import { useState } from 'react';
import { CalendarClock, ChevronDown, ChevronUp, Sparkles, MapPin, Lightbulb } from 'lucide-react';

interface TimelineItem {
  time: string; emoji: string; title: string; desc: string;
  type: string; spot?: string | null; tip?: string;
}
interface Timeline {
  date: string; match_time: string; summary: string;
  timeline: TimelineItem[]; key_points: string[];
}

type RoleType = 'player' | 'cheerer' | 'audience' | 'traveler';
type CompanionType = 'solo' | 'couple' | 'family' | 'group';

interface Props {
  eventTitle: string; region: string; venue: string;
  date: string; sport: string; lat: number; lng: number;
}

const TYPE_COLOR: Record<string, string> = {
  준비:   '#6C757D',
  이동:   '#1565C0',
  식사:   '#E65100',
  경기:   '#1A7A54',
  관광:   '#7B1FA2',
  휴식:   '#00838F',
  뒤풀이: '#AD1457',
};

const ROLE_OPTIONS = [
  { key: 'player'   as RoleType, icon: '🏅', label: '선수' },
  { key: 'cheerer'  as RoleType, icon: '📣', label: '응원단' },
  { key: 'audience' as RoleType, icon: '👀', label: '관람객' },
  { key: 'traveler' as RoleType, icon: '🗺️', label: '여행객' },
];

export function MatchDayTimeline({ eventTitle, region, venue, date, sport, lat, lng }: Props) {
  const [timeline, setTimeline]   = useState<Timeline | null>(null);
  const [loading,  setLoading]    = useState(false);
  const [error,    setError]      = useState('');
  const [role,     setRole]       = useState<RoleType>('audience');
  const [companion,setCompanion]  = useState<CompanionType>('couple');
  const [headcount,setHeadcount]  = useState(2);
  const [startTime,setStartTime]  = useState('14:00');
  const [expanded, setExpanded]   = useState(true);
  const [open,     setOpen]       = useState(false);

  const generate = async () => {
    setLoading(true); setError('');
    try {
      // 주변 음식점 + 날씨 병렬
      const [foodRes, weatherRes] = await Promise.allSettled([
        fetch(`/api/tour?lat=${lat}&lng=${lng}&type=39&rows=4`).then(r => r.json()),
        fetch(`/api/weather?lat=${lat}&lng=${lng}&date=${date}`).then(r => r.json()),
      ]);
      const nearbyFood = foodRes.status === 'fulfilled' ? (foodRes.value.items || []).slice(0, 4) : [];
      const weather    = weatherRes.status === 'fulfilled'
        ? weatherRes.value.forecasts?.find((f: any) => f.label === '당일') || null : null;

      const res = await fetch('/api/ai-timeline', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventTitle, region, venue, date, sport, startTime,
          role, companion, headcount, nearbyFood, weather }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      setTimeline(data.timeline);
      setOpen(true);
    } catch { setError('타임라인 생성 중 오류가 발생했어요. 다시 시도해주세요.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="mb-8">
      {/* 헤더 */}
      <button onClick={() => setExpanded(v => !v)}
        className="flex items-center gap-2 mb-2 w-full text-left">
        <div className="flex items-center gap-1.5 bg-[#1565C0] text-white text-[13px] font-bold px-3 py-1.5 rounded-full">
          <CalendarClock className="w-3.5 h-3.5"/> 경기 당일 타임라인
        </div>
        <span className="text-[11px] text-muted">경기 시작부터 끝까지 시간표</span>
        {expanded ? <ChevronUp className="w-4 h-4 text-muted ml-auto"/> : <ChevronDown className="w-4 h-4 text-muted ml-auto"/>}
      </button>

      {expanded && (
        <div>
          {/* 설정 패널 */}
          {!timeline && (
            <div className="bg-white border border-border rounded-2xl p-4 space-y-3">
              {/* 역할 */}
              <div>
                <div className="text-[12px] font-bold text-ink mb-1.5">역할</div>
                <div className="flex gap-2">
                  {ROLE_OPTIONS.map(r => (
                    <button key={r.key} onClick={() => setRole(r.key)}
                      className={`flex-1 flex flex-col items-center py-2 rounded-xl border-2 transition-all text-[11px] font-semibold
                        ${role === r.key ? 'border-[#1565C0] bg-[#EAF4FF] text-[#1565C0]' : 'border-border text-muted hover:border-[#1565C0]'}`}>
                      <span className="text-base">{r.icon}</span>{r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 경기 시작 시간 */}
              <div className="flex items-center gap-3">
                <span className="text-[12px] font-bold text-ink">경기 시작</span>
                <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)}
                  className="text-[13px] px-3 py-1.5 border border-border rounded-xl focus:outline-none focus:border-[#1565C0]"/>
              </div>

              {/* 동행 */}
              <div className="flex items-center gap-3">
                <span className="text-[12px] font-bold text-ink">동행</span>
                {(['solo','couple','family','group'] as CompanionType[]).map(c => (
                  <button key={c} onClick={() => setCompanion(c)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all
                      ${companion === c ? 'border-[#1565C0] bg-[#EAF4FF] text-[#1565C0]' : 'border-border text-muted'}`}>
                    {c === 'solo' ? '혼자' : c === 'couple' ? '2인' : c === 'family' ? '가족' : '단체'}
                  </button>
                ))}
                {companion !== 'solo' && (
                  <div className="flex items-center gap-1.5 ml-2">
                    <button onClick={() => setHeadcount(h => Math.max(1, h - 1))}
                      className="w-5 h-5 rounded-full border border-border text-[12px] font-bold text-muted hover:border-[#1565C0]">-</button>
                    <span className="text-[13px] font-bold w-4 text-center">{headcount}</span>
                    <button onClick={() => setHeadcount(h => Math.min(20, h + 1))}
                      className="w-5 h-5 rounded-full border border-border text-[12px] font-bold text-muted hover:border-[#1565C0]">+</button>
                    <span className="text-[11px] text-muted">명</span>
                  </div>
                )}
              </div>

              <button onClick={generate} disabled={loading}
                className={`w-full py-3.5 rounded-xl flex items-center justify-center gap-2 font-bold transition-all
                  ${loading ? 'bg-[#EAF4FF] cursor-wait' : 'bg-[#1565C0] text-white hover:opacity-90'}`}>
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-[#1565C0] border-t-transparent rounded-full animate-spin"/>
                    <span className="text-[13px] text-[#1565C0]">타임라인 생성 중...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4"/>
                    <span className="text-[14px]">경기 당일 타임라인 생성</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* 타임라인 결과 */}
          {timeline && (
            <div>
              {/* 요약 */}
              <div className="bg-[#1565C0] text-white rounded-2xl px-4 py-3 mb-3">
                <div className="text-[11px] text-blue-200 mb-0.5">📅 {timeline.date} · 경기 {timeline.match_time} 시작</div>
                <div className="text-[15px] font-extrabold">{timeline.summary}</div>
              </div>

              {/* 핵심 포인트 */}
              {timeline.key_points?.length > 0 && (
                <div className="flex gap-2 flex-wrap mb-3">
                  {timeline.key_points.map((pt, i) => (
                    <div key={i} className="flex items-center gap-1 bg-[#EAF4FF] border border-[#BBDEFB] rounded-full px-2.5 py-1 text-[11px] text-[#1565C0] font-semibold">
                      <Lightbulb className="w-3 h-3"/>{pt}
                    </div>
                  ))}
                </div>
              )}

              {/* 타임라인 항목 */}
              <div className="space-y-0 relative">
                {timeline.timeline.map((item, i) => {
                  const color = TYPE_COLOR[item.type] || '#888';
                  const isMatch = item.type === '경기';
                  return (
                    <div key={i} className="flex gap-3">
                      {/* 시간 + 선 */}
                      <div className="flex flex-col items-center w-14 flex-shrink-0">
                        <div className={`text-[11px] font-bold mt-0.5 ${isMatch ? 'text-[#1A7A54]' : 'text-muted'}`}>
                          {item.time}
                        </div>
                        {i < timeline.timeline.length - 1 && (
                          <div className="w-px flex-1 mt-1" style={{ background: color + '40', minHeight: 20 }}/>
                        )}
                      </div>

                      {/* 도트 */}
                      <div className="flex flex-col items-center flex-shrink-0 mt-0.5">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-base flex-shrink-0 ${isMatch ? 'ring-2 ring-offset-1 ring-[#1A7A54]' : ''}`}
                          style={{ background: color + '20', border: `2px solid ${color}` }}>
                          {item.emoji}
                        </div>
                        {i < timeline.timeline.length - 1 && (
                          <div className="w-px flex-1 mt-1" style={{ background: color + '20', minHeight: 20 }}/>
                        )}
                      </div>

                      {/* 내용 */}
                      <div className={`flex-1 pb-4 ${isMatch ? 'bg-[#F0FFF8] border border-[#C8E6C9] rounded-xl px-3 py-2 mb-2' : ''}`}>
                        <div className="flex items-center gap-2 flex-wrap mb-0.5">
                          <span className={`text-[13px] font-bold ${isMatch ? 'text-[#1A7A54]' : 'text-ink'}`}>
                            {item.title}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                            style={{ background: color + '20', color }}>
                            {item.type}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#555] leading-relaxed">{item.desc}</p>
                        {item.spot && (
                          <div className="flex items-center gap-1 mt-1 text-[11px] text-[#1565C0] font-semibold">
                            <MapPin className="w-3 h-3"/>{item.spot}
                          </div>
                        )}
                        {item.tip && (
                          <div className="flex items-center gap-1 mt-1 text-[11px] text-muted italic">
                            <Lightbulb className="w-3 h-3 text-yellow-500"/>{item.tip}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button onClick={() => setTimeline(null)}
                className="flex items-center gap-1.5 text-[12px] text-muted hover:text-[#1565C0] transition-colors mt-2">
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
