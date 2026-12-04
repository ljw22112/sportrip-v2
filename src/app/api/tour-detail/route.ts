/**
 * TourAPI 상세 정보 프록시 — 운영시간·휴무일 조회
 * GET /api/tour-detail?contentId=123456&contentTypeId=39
 *
 * contentTypeId별 반환 필드:
 *  39(음식점): opentimefood → opentime, restdatefood → restdate
 *  32(숙박):   checkintime/checkouttime → opentime
 *  28(레포츠): usetimeleports → opentime, restdateleports → restdate
 *  12(관광지): opentime, restdate
 *  14(문화시설): usetimeculture → opentime, restdateculture → restdate
 */
import { NextRequest, NextResponse } from 'next/server';

const SERVICE_KEY = process.env.TOUR_API_KEY || '';
const BASE_URL    = 'https://apis.data.go.kr/B551011/KorService1/detailIntro1';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const contentId     = searchParams.get('contentId');
  const contentTypeId = searchParams.get('contentTypeId') || '12';

  if (!contentId) {
    return NextResponse.json({ error: 'contentId 필요' }, { status: 400 });
  }

  if (!SERVICE_KEY) {
    return NextResponse.json({ opentime: '', restdate: '' });
  }

  try {
    const params = new URLSearchParams({
      serviceKey:    SERVICE_KEY,
      MobileOS:      'ETC',
      MobileApp:     'SpoTrip',
      _type:         'json',
      contentId,
      contentTypeId,
    });

    const res = await fetch(`${BASE_URL}?${params}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const json = await res.json();
    const raw  = json?.response?.body?.items?.item;
    const data = Array.isArray(raw) ? raw[0] : raw;

    if (!data) return NextResponse.json({ opentime: '', restdate: '', reservationUrl: '', firstMenu: '' });

    let opentime       = '';
    let restdate       = '';
    let reservationUrl = '';
    let firstMenu      = '';

    switch (contentTypeId) {
      case '39': // 음식점
        opentime       = data.opentimefood    || '';
        restdate       = data.restdatefood    || '';
        reservationUrl = data.reservationurl  || '';
        firstMenu      = data.firstmenu       || data.treatmenu || '';
        break;
      case '32': // 숙박
        {
          const ci = data.checkintime  || '';
          const co = data.checkouttime || '';
          opentime       = ci || co ? `체크인 ${ci || '-'} / 체크아웃 ${co || '-'}` : '';
          reservationUrl = data.reservationurl || '';
        }
        break;
      case '28': // 레포츠
        opentime = data.openperiod       || data.usetimeleports || '';
        restdate = data.restdateleports  || '';
        break;
      case '14': // 문화시설
        opentime = data.usetimeculture   || data.opentime || '';
        restdate = data.restdateculture  || data.restdate || '';
        break;
      default:   // 12 관광지 등
        opentime = data.opentime  || '';
        restdate = data.restdate  || '';
    }

    return NextResponse.json({ opentime, restdate, reservationUrl, firstMenu }, {
      headers: { 'Cache-Control': 's-maxage=3600, stale-while-revalidate=1800' },
    });

  } catch (err: any) {
    console.error('TourDetail 오류:', err.message);
    return NextResponse.json({ opentime: '', restdate: '', error: err.message });
  }
}
