/**
 * TourAPI 프록시 라우트
 * 위치기반관광정보조회 (한국관광공사)
 * GET /api/tour?lat=37.5&lng=126.9&type=12&barrierFree=1
 *
 * contentTypeId:
 *  12=관광지  14=문화시설  15=행사/축제  32=숙박  39=음식점
 */
import { NextRequest, NextResponse } from 'next/server';

const SERVICE_KEY = process.env.TOUR_API_KEY || '';
const BASE_URL    = 'https://apis.data.go.kr/B551011/KorService1/locationBasedList1';

// ── 모듈 레벨 캐시 (1시간 TTL) ──
interface CacheEntry { data: any; expiresAt: number; }
const TOUR_CACHE = new Map<string, CacheEntry>();
const CACHE_TTL  = 60 * 60 * 1000; // 1시간 (ms)

function getCached(key: string): any | null {
  const entry = TOUR_CACHE.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) { TOUR_CACHE.delete(key); return null; }
  return entry.data;
}
function setCache(key: string, data: any): void {
  // 캐시 최대 200개 — 오래된 것부터 삭제
  if (TOUR_CACHE.size >= 200) {
    const oldest = [...TOUR_CACHE.entries()].sort((a,b) => a[1].expiresAt - b[1].expiresAt)[0];
    if (oldest) TOUR_CACHE.delete(oldest[0]);
  }
  TOUR_CACHE.set(key, { data, expiresAt: Date.now() + CACHE_TTL });
}

// 콘텐츠 타입별 최적 반경 (레포츠·숙박은 넓게, 음식점은 좁게)
const TYPE_RADIUS: Record<string, number> = {
  '12': 15000, // 관광지 15km
  '14': 12000, // 문화시설 12km
  '15': 20000, // 행사/축제 20km
  '28': 20000, // 레포츠 20km
  '32': 10000, // 숙박 10km
  '39':  5000, // 음식점 5km (가까운 곳 우선)
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat         = searchParams.get('lat');
  const lng         = searchParams.get('lng');
  const type        = searchParams.get('type') || '12';
  const barrierFree = searchParams.get('barrierFree') === '1';
  const rows        = parseInt(searchParams.get('rows') || '10', 10);
  const contentType = barrierFree ? '12' : type;
  const radius      = TYPE_RADIUS[contentType] ?? 12000;

  if (!lat || !lng) {
    return NextResponse.json({ error: '위도·경도 필요' }, { status: 400 });
  }

  if (!SERVICE_KEY) {
    return NextResponse.json({ error: 'TOUR_API_KEY 미설정', items: [] }, { status: 200 });
  }

  // ── 캐시 조회 ──
  const cacheKey = `tour:${lat}:${lng}:${contentType}:${rows}:${barrierFree}`;
  const cached = getCached(cacheKey);
  if (cached) {
    return NextResponse.json({ ...cached, source: 'cache' }, {
      headers: { 'Cache-Control': 'no-store' }
    });
  }

  try {
    const params = new URLSearchParams({
      serviceKey:    SERVICE_KEY,
      numOfRows:     String(Math.min(rows, 20)),
      pageNo:        '1',
      MobileOS:      'ETC',
      MobileApp:     'SpoTrip',
      _type:         'json',
      contentTypeId: contentType,
      mapX:          lng,
      mapY:          lat,
      radius:        String(radius),
      arrange:       'E', // 거리순
    });

    const res = await fetch(`${BASE_URL}?${params}`, {
      cache: 'no-store',
    });

    if (!res.ok) throw new Error(`TourAPI HTTP ${res.status}`);

    const json = await res.json();
    const header = json?.response?.header;

    if (header?.resultCode !== '0000') {
      throw new Error(`TourAPI 오류: ${header?.resultMsg}`);
    }

    const raw   = json?.response?.body?.items?.item ?? [];
    const items = Array.isArray(raw) ? raw : (raw ? [raw] : []);

    const result = items.map((item: any) => ({
      name:       item.title      || '',
      addr:       item.addr1      || '',
      tel:        item.tel        || '',
      dist:       item.dist       || 0,
      img:        item.firstimage || item.firstimage2 || '',
      url:        item.homepage   || '',
      desc:       item.overview   || '',
      lat:        parseFloat(item.mapy)  || 0,  // 동선 최적화용 좌표
      lng:        parseFloat(item.mapx)  || 0,
      contentId:  item.contentid  || '',
      typeId:     item.contenttypeid || contentType,
    }));

    // ── 캐시 저장 ──
    setCache(cacheKey, { items: result });

    return NextResponse.json({ items: result, source: 'tourapi' }, {
      headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' }
    });

  } catch (err: any) {
    console.error('TourAPI 오류:', err.message);
    return NextResponse.json({ items: [], error: err.message, source: 'error' }, {
      headers: { 'Cache-Control': 'no-store' }
    });
  }
}
