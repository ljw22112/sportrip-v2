'use client';
import { useState } from 'react';
import { Train, MapPin, ExternalLink } from 'lucide-react';

interface Props {
  region: string;
  venue: string;
  eventTitle: string;
  date: string;
}

// 지역 → 가장 가까운 KTX/SRT 역 매핑
const REGION_KTX: Record<string, { ktx: string; srt?: string; note?: string }> = {
  서울:  { ktx: '서울역',    srt: '수서역',    note: '1·4호선 환승' },
  부산:  { ktx: '부산역',    srt: '부산역',     note: '1호선 환승' },
  대구:  { ktx: '동대구역',  srt: '동대구역',   note: '1호선 환승' },
  인천:  { ktx: '인천공항역', note: '공항철도 직결' },
  광주:  { ktx: '광주송정역', srt: '광주송정역', note: '1호선 환승' },
  대전:  { ktx: '대전역',    srt: '대전역',     note: '1호선 환승' },
  울산:  { ktx: '울산역',    note: '태화강 방면 셔틀 버스' },
  경기:  { ktx: '수원역',    note: '1호선·분당선 환승' },
  강원:  { ktx: '강릉역',    note: '수도권에서 경강선 직결' },
  충북:  { ktx: '오송역',    note: '청주 방면 충청권 광역버스' },
  충남:  { ktx: '천안아산역', srt: '천안아산역', note: '1호선·장항선 환승' },
  전북:  { ktx: '전주역',    note: '전라선 경유' },
  전남:  { ktx: '목포역',    srt: '목포역',     note: '남해안 여행 거점' },
  경북:  { ktx: '김천구미역', note: '구미·김천 방면 버스' },
  경남:  { ktx: '창원중앙역', note: '마산·창원 셔틀 버스' },
  세종:  { ktx: '오송역',    note: '오송역에서 세종으로 버스 연결' },
  제주:  { ktx: '제주국제공항', note: 'KTX 없음 — 항공 이용' },
};

export function TransitGuide({ region, venue, eventTitle, date }: Props) {
  const [from, setFrom] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const transit = REGION_KTX[region] || { ktx: `${region} 역`, note: '지역 내 대중교통 이용' };

  const encVenue   = encodeURIComponent(venue);
  const encFrom    = encodeURIComponent(from || '서울');
  const encStation = encodeURIComponent(transit.ktx);

  // 네이버 기차 검색
  const naverTrainUrl = `https://m.search.naver.com/search.naver?query=${encFrom}+${encStation}+기차`;
  // 코레일 열차조회
  const korailUrl     = `https://www.letskorail.com/ebizprd/EbizPrdTicketpr21500W.do?loginredirect=N`;
  // SRT 조회
  const srtUrl        = `https://etk.srail.kr/main.do`;
  // 네이버 지도 길찾기 (기차역 → 경기장)
  const mapUrl        = `https://map.naver.com/v5/directions/${encStation}/-/-/${encVenue},-/${encVenue}/transit`;

  return (
    <div className="border-2 border-border rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-border bg-[#F7F7F6]">
        <div className="flex items-center gap-2">
          <Train className="w-5 h-5 text-[#1565C0]"/>
          <h3 className="font-bold text-[16px] text-ink">🚄 교통편 안내</h3>
        </div>
        <p className="text-[13px] text-muted mt-0.5">
          {region} 행 KTX/SRT 조회 및 경기장 이동 경로
        </p>
      </div>

      <div className="p-5 space-y-4">
        {/* 가장 가까운 역 */}
        <div className="flex items-start gap-3 p-3 bg-[#EAF4FF] rounded-xl">
          <div className="text-2xl mt-0.5">🚉</div>
          <div>
            <div className="font-bold text-[14px] text-[#1565C0]">
              {region} 최근접 KTX역: {transit.ktx}
            </div>
            {transit.srt && (
              <div className="text-[13px] text-[#1565C0] mt-0.5">SRT: {transit.srt}</div>
            )}
            {transit.note && (
              <div className="text-[12px] text-muted mt-1">💡 {transit.note}</div>
            )}
          </div>
        </div>

        {/* 출발지 입력 */}
        <div>
          <label className="block text-[12px] font-semibold text-muted mb-1.5">
            📍 출발지 입력 (기차역 조회용)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={from}
              onChange={e => { setFrom(e.target.value); setSubmitted(false); }}
              onKeyDown={e => { if (e.key==='Enter') setSubmitted(true); }}
              placeholder="예: 서울, 수원, 대전..."
              className="flex-1 border-2 border-border rounded-xl px-4 py-2.5 text-[14px] outline-none focus:border-[#1565C0] transition-colors"
            />
            <button
              onClick={() => setSubmitted(true)}
              className="px-4 py-2.5 bg-[#1565C0] text-white font-bold text-[13px] rounded-xl hover:bg-[#0D47A1] transition-colors whitespace-nowrap"
            >
              조회
            </button>
          </div>
        </div>

        {/* 예약 링크들 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a
            href={submitted && from ? naverTrainUrl : korailUrl}
            target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-3 p-3.5 border-2 border-[#E0E0E0] rounded-xl hover:border-[#1565C0] transition-all group"
          >
            <div className="w-9 h-9 bg-[#19CE60] rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-white font-black text-[13px]">N</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-[13px] text-ink group-hover:text-[#1565C0]">네이버 기차 조회</div>
              <div className="text-[11px] text-muted truncate">
                {submitted && from ? `${from} → ${transit.ktx}` : '네이버로 열차 검색'}
              </div>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-muted group-hover:text-[#1565C0] flex-shrink-0"/>
          </a>

          <a
            href={korailUrl}
            target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-3 p-3.5 border-2 border-[#E0E0E0] rounded-xl hover:border-[#1565C0] transition-all group"
          >
            <div className="w-9 h-9 bg-[#1565C0] rounded-lg flex items-center justify-center flex-shrink-0">
              <Train className="w-4 h-4 text-white"/>
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-[13px] text-ink group-hover:text-[#1565C0]">코레일 예매</div>
              <div className="text-[11px] text-muted">KTX · 무궁화 · ITX</div>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-muted group-hover:text-[#1565C0] flex-shrink-0"/>
          </a>

          {transit.srt && (
            <a
              href={srtUrl}
              target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-3 p-3.5 border-2 border-[#E0E0E0] rounded-xl hover:border-[#E53935] transition-all group"
            >
              <div className="w-9 h-9 bg-[#E53935] rounded-lg flex items-center justify-center flex-shrink-0">
                <span className="text-white font-black text-[11px]">SRT</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-[13px] text-ink group-hover:text-[#E53935]">SRT 예매</div>
                <div className="text-[11px] text-muted">수서 출발 고속열차</div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-muted group-hover:text-[#E53935] flex-shrink-0"/>
            </a>
          )}

          <a
            href={mapUrl}
            target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-3 p-3.5 border-2 border-[#E0E0E0] rounded-xl hover:border-[#1A7A54] transition-all group"
          >
            <div className="w-9 h-9 bg-[#1A7A54] rounded-lg flex items-center justify-center flex-shrink-0">
              <MapPin className="w-4 h-4 text-white"/>
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-[13px] text-ink group-hover:text-[#1A7A54]">역 → 경기장 대중교통</div>
              <div className="text-[11px] text-muted truncate">{transit.ktx} → {venue}</div>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-muted group-hover:text-[#1A7A54] flex-shrink-0"/>
          </a>
        </div>

        {/* 날짜 안내 */}
        <div className="text-[12px] text-muted bg-[#F7F7F6] rounded-xl px-4 py-3">
          💡 대회일 <strong>{date}</strong> 기준으로 1~2일 전 출발 기차를 먼저 예매하세요.
          성수기 대회는 좌석이 빠르게 소진됩니다.
        </div>
      </div>
    </div>
  );
}
