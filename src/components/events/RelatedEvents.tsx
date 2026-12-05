'use client';
import Link from 'next/link';
import { EVENTS, calcDday, calcStatus } from '@/lib/data';
import { getSportInfo } from '@/lib/sports';

interface Props {
  currentId: number;
  region: string;
  date: string;        // YYYY-MM-DD
  sport: string;
}

export function RelatedEvents({ currentId, region, date, sport }: Props) {
  const base = new Date(date).getTime();

  // 같은 지역, 45일 이내, 현재 대회 제외
  const related = EVENTS.filter(ev => {
    if (ev.id === currentId) return false;
    if (ev.region !== region) return false;
    const diff = Math.abs(new Date(ev.start).getTime() - base) / 86_400_000;
    return diff <= 45;
  })
    .sort((a, b) => {
      // 같은 종목 우선, 그 다음 날짜순
      const aSame = a.sport === sport ? 0 : 1;
      const bSame = b.sport === sport ? 0 : 1;
      if (aSame !== bSame) return aSame - bSame;
      return Math.abs(new Date(a.start).getTime() - base) - Math.abs(new Date(b.start).getTime() - base);
    })
    .slice(0, 3);

  if (related.length === 0) return null;

  return (
    <div className="border-2 border-border rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-border bg-[#F7F7F6]">
        <h3 className="font-bold text-[16px] text-ink">
          🗺️ {region} 주변 대회 · 같은 기간
        </h3>
        <p className="text-[13px] text-muted mt-0.5">이 대회 ±45일 이내 같은 지역 스포츠 행사</p>
      </div>

      <div className="divide-y divide-border">
        {related.map(ev => {
          const sp = getSportInfo(ev.sport);
          const dday = calcDday(ev.start);
          const done = calcStatus(ev.start, ev.end) === 'done';

          return (
            <Link
              key={ev.id}
              href={`/events/${ev.id}`}
              className="flex items-center gap-4 px-5 py-4 hover:bg-[#F9F9F8] transition-colors group"
            >
              {/* 종목 아이콘 */}
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: sp.color + '18' }}
              >
                <img src={sp.icon} alt={sp.label} className="w-7 h-7 object-contain" />
              </div>

              {/* 텍스트 */}
              <div className="flex-1 min-w-0">
                <div className="font-bold text-[14px] text-ink truncate group-hover:text-[#1A7A54] transition-colors">
                  {ev.title}
                </div>
                <div className="text-[12px] text-muted mt-0.5">
                  {ev.sport} · {ev.start}{ev.end && ev.end !== ev.start ? ` ~ ${ev.end}` : ''}
                </div>
              </div>

              {/* D-day 뱃지 */}
              <div className="flex-shrink-0">
                {done ? (
                  <span className="text-[12px] text-faint bg-[#F7F7F6] px-2 py-1 rounded-full font-semibold">종료</span>
                ) : (
                  <span
                    className="text-[12px] font-bold px-3 py-1 rounded-full text-white"
                    style={{ background: sp.color }}
                  >
                    {dday}
                  </span>
                )}
              </div>

              {/* 화살표 */}
              <svg className="w-4 h-4 text-muted group-hover:text-[#1A7A54] transition-colors flex-shrink-0"
                fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6"/>
              </svg>
            </Link>
          );
        })}
      </div>

      <div className="px-5 py-3 bg-[#F7F7F6] border-t border-border">
        <Link
          href={`/events?region=${encodeURIComponent(region)}`}
          className="text-[13px] font-semibold text-[#1A7A54] hover:underline"
        >
          {region} 대회 전체 보기 →
        </Link>
      </div>
    </div>
  );
}
