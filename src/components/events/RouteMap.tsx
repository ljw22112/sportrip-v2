'use client';
import { useEffect, useRef, useState } from 'react';

declare global { interface Window { kakao: any } }

const KAKAO_KEY = 'ea0bac9cb1bcae92ec228bcd1bbed72f';

// Day별 경로 색상
const DAY_COLORS = ['#1A7A54', '#1565C0', '#7B1FA2'];
const DAY_LABELS = ['전날', '대회 당일', '다음날'];

export interface RoutePlace {
  name:     string;
  type:     string;
  lat?:     number | null;
  lng?:     number | null;
  duration: string;
}

export interface RouteDay {
  label:  string;
  places: RoutePlace[];
}

interface Props {
  days:      RouteDay[];
  venueLat:  number;
  venueLng:  number;
  venueName: string;
}

export function RouteMap({ days, venueLat, venueLng, venueName }: Props) {
  const mapRef   = useRef<HTMLDivElement>(null);
  const mapObjRef = useRef<any>(null);
  const [loaded, setLoaded] = useState(false);

  // ── SDK 로드 (이미 로드됐으면 재사용) ──
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.kakao?.maps) { setLoaded(true); return; }
    if (document.querySelector('script[data-kakao]')) {
      const check = setInterval(() => {
        if (window.kakao?.maps) { setLoaded(true); clearInterval(check); }
      }, 100);
      return () => clearInterval(check);
    }
    const script = document.createElement('script');
    script.src = `//dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_KEY}&autoload=false`;
    script.setAttribute('data-kakao', '1');
    script.onload = () => window.kakao.maps.load(() => setLoaded(true));
    document.head.appendChild(script);
  }, []);

  // ── 지도 초기화 & 경로 렌더링 (days 바뀌면 재렌더) ──
  useEffect(() => {
    if (!loaded || !mapRef.current) return;

    const kakao = window.kakao;

    // 기존 지도 재사용 or 새로 생성
    let map = mapObjRef.current;
    if (!map) {
      map = new kakao.maps.Map(mapRef.current, {
        center: new kakao.maps.LatLng(venueLat, venueLng),
        level:  7,
      });
      map.addControl(new kakao.maps.ZoomControl(), kakao.maps.ControlPosition.RIGHT);
      mapObjRef.current = map;
    } else {
      // 오버레이/폴리라인 초기화를 위해 지도 컨테이너 비우고 재생성
      mapObjRef.current = null;
      map = new kakao.maps.Map(mapRef.current, {
        center: new kakao.maps.LatLng(venueLat, venueLng),
        level:  7,
      });
      map.addControl(new kakao.maps.ZoomControl(), kakao.maps.ControlPosition.RIGHT);
      mapObjRef.current = map;
    }
    // ── 대회장 마커 ──
    const venueEl = document.createElement('div');
    venueEl.innerHTML = `
      <div style="
        display:flex;flex-direction:column;align-items:center;
        font-family:Pretendard,sans-serif;
      ">
        <div style="
          background:#E53935;color:white;border:2.5px solid white;
          border-radius:50%;width:36px;height:36px;
          display:flex;align-items:center;justify-content:center;
          font-size:18px;box-shadow:0 3px 10px rgba(0,0,0,0.4);
        ">🏟️</div>
        <div style="
          background:rgba(229,57,53,0.9);color:white;
          font-size:11px;font-weight:800;padding:2px 7px;
          border-radius:10px;margin-top:3px;white-space:nowrap;
        ">${venueName}</div>
        <div style="
          width:0;height:0;border-left:5px solid transparent;
          border-right:5px solid transparent;
          border-top:6px solid rgba(229,57,53,0.9);
        "></div>
      </div>`;
    new kakao.maps.CustomOverlay({
      position: new kakao.maps.LatLng(venueLat, venueLng),
      content: venueEl, yAnchor: 1, zIndex: 10,
    }).setMap(map);

    // ── Day별 마커 + Polyline ──
    const allCoords: any[] = [];

    days.forEach((day, di) => {
      const color = DAY_COLORS[di] || '#555';
      const pathCoords: any[] = [new kakao.maps.LatLng(venueLat, venueLng)];
      let spotIdx = 0;

      day.places.forEach((place) => {
        if (!place.lat || !place.lng) return;
        const latlng = new kakao.maps.LatLng(place.lat, place.lng);
        pathCoords.push(latlng);
        allCoords.push(latlng);
        spotIdx++;

        // 커스텀 번호 마커
        const el = document.createElement('div');
        el.innerHTML = `
          <div style="
            display:flex;flex-direction:column;align-items:center;
            font-family:Pretendard,sans-serif;
          ">
            <div style="
              background:${color};color:white;border:2.5px solid white;
              border-radius:50%;width:30px;height:30px;
              display:flex;align-items:center;justify-content:center;
              font-size:12px;font-weight:900;
              box-shadow:0 2px 8px rgba(0,0,0,0.35);
            ">D${di+1}-${spotIdx}</div>
            <div style="
              background:rgba(0,0,0,0.75);color:white;
              font-size:10px;font-weight:700;padding:2px 6px;
              border-radius:8px;margin-top:2px;white-space:nowrap;
              max-width:90px;overflow:hidden;text-overflow:ellipsis;
            ">${place.name}</div>
            <div style="
              width:0;height:0;border-left:4px solid transparent;
              border-right:4px solid transparent;
              border-top:5px solid rgba(0,0,0,0.75);
            "></div>
          </div>`;
        new kakao.maps.CustomOverlay({
          position: latlng, content: el, yAnchor: 1, zIndex: 5 + di,
        }).setMap(map);
      });

      // Polyline (대회장 → 각 Spot)
      if (pathCoords.length > 1) {
        new kakao.maps.Polyline({
          path:           pathCoords,
          strokeColor:    color,
          strokeOpacity:  0.75,
          strokeWeight:   3,
          strokeStyle:    'solid',
        }).setMap(map);
      }
    });

    // 모든 마커가 보이도록 범위 조정
    if (allCoords.length > 0) {
      const bounds = new kakao.maps.LatLngBounds();
      bounds.extend(new kakao.maps.LatLng(venueLat, venueLng));
      allCoords.forEach(c => bounds.extend(c));
      map.setBounds(bounds, 60);
    }
  }, [loaded, days, venueLat, venueLng, venueName]); // days 변경 시 재렌더링

  return (
    <div className="mb-4">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[13px] font-bold text-ink">🗺️ AI 추천 동선 지도</span>
        {/* 범례 */}
        <div className="flex gap-2 ml-auto">
          {DAY_LABELS.map((label, i) => (
            <div key={i} className="flex items-center gap-1">
              <div className="w-3 h-1.5 rounded-full" style={{ background: DAY_COLORS[i] }}/>
              <span className="text-[10px] text-muted">{label}</span>
            </div>
          ))}
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-red-500 text-[8px] flex items-center justify-center">🏟</div>
            <span className="text-[10px] text-muted">대회장</span>
          </div>
        </div>
      </div>
      <div className="relative w-full rounded-2xl overflow-hidden border border-border"
        style={{ height: 280 }}>
        {!loaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#E8F0E4] z-10">
            <div className="text-center">
              <div className="text-3xl mb-1">🗺️</div>
              <p className="text-[13px] text-muted font-semibold">지도 불러오는 중...</p>
            </div>
          </div>
        )}
        <div ref={mapRef} className="w-full h-full"/>
      </div>
      <p className="text-[11px] text-muted mt-1 text-right">
        🔴 대회장 | 번호 마커: 각 날의 추천 Spot
      </p>
    </div>
  );
}
