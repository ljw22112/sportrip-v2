/**
 * 공공데이터포털 전국 대회 정보 갱신 스크립트
 * GitHub Actions에서 주간 실행됩니다.
 *
 * 환경 변수:
 *   PUBLIC_DATA_API_KEY  — 공공데이터포털 API 키 (GitHub Secret)
 */

const fs   = require('fs');
const path = require('path');
const https = require('https');

const API_KEY  = process.env.PUBLIC_DATA_API_KEY;
const DATA_PATH = path.resolve(__dirname, '../src/lib/data.ts');

if (!API_KEY) {
  console.log('[fetch-events] PUBLIC_DATA_API_KEY 없음 — 스킵');
  process.exit(0);
}

/** 공공데이터포털 전국대회정보 API 조회 */
async function fetchPage(pageNo, numOfRows = 100) {
  const qs = new URLSearchParams({
    serviceKey: API_KEY,
    pageNo:     String(pageNo),
    numOfRows:  String(numOfRows),
    type:       'json',
  });
  const url = `https://api.data.go.kr/openapi/tn_pubr_public_sport_event_info?${qs}`;
  return new Promise((resolve, reject) => {
    https.get(url, res => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => {
        try { resolve(JSON.parse(raw)); } catch(e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function normalizeRegion(addr) {
  const map = {
    '서울': '서울', '부산': '부산', '대구': '대구', '인천': '인천',
    '광주': '광주', '대전': '대전', '울산': '울산', '경기': '경기',
    '강원': '강원', '충북': '충북', '충남': '충남', '전북': '전북',
    '전남': '전남', '경북': '경북', '경남': '경남', '세종': '세종', '제주': '제주',
  };
  for (const [key, val] of Object.entries(map)) {
    if (addr && addr.includes(key)) return val;
  }
  return '기타';
}

function mapSport(sportName) {
  const sp = sportName || '';
  if (sp.includes('마라톤') || sp.includes('달리기')) return '마라톤';
  if (sp.includes('사이클') || sp.includes('자전거')) return '사이클';
  if (sp.includes('수영') || sp.includes('철인')) return '수영';
  if (sp.includes('태권도')) return '태권도';
  if (sp.includes('축구')) return '축구';
  if (sp.includes('야구')) return '야구';
  if (sp.includes('배구')) return '배구';
  if (sp.includes('농구')) return '농구';
  if (sp.includes('테니스')) return '테니스';
  if (sp.includes('배드민턴')) return '배드민턴';
  if (sp.includes('골프')) return '골프';
  if (sp.includes('유도')) return '유도';
  if (sp.includes('수영')) return '수영';
  return '종합';
}

async function main() {
  console.log('[fetch-events] 공공데이터 API 조회 시작');

  let allItems = [];
  let page = 1;
  while (true) {
    const data = await fetchPage(page);
    const body = data?.response?.body;
    if (!body || !body.items) break;
    const items = Array.isArray(body.items) ? body.items : [body.items];
    if (items.length === 0) break;
    allItems = allItems.concat(items);
    if (allItems.length >= body.totalCount) break;
    page++;
  }

  console.log(`[fetch-events] ${allItems.length}개 대회 정보 수집`);

  // 2026년 이후 대회만 필터
  const year = new Date().getFullYear();
  const filtered = allItems
    .filter(it => {
      const startYr = it.eventStartDe ? parseInt(it.eventStartDe.slice(0,4)) : 0;
      return startYr >= year;
    })
    .slice(0, 300);  // 최대 300개

  // 현재 data.ts에서 수동 입력된 이벤트(id < 200) 보존
  const currentSrc = fs.readFileSync(DATA_PATH, 'utf-8');
  const manualMatch = currentSrc.match(/\/\/ ── 수동 입력 ──([\s\S]*?)\/\/ ── 자동 수집 ──/);
  const manualBlock = manualMatch ? manualMatch[1] : '';

  // 자동 수집 이벤트 생성
  let nextId = 200;
  const autoEvents = filtered.map(it => {
    const startStr = it.eventStartDe ? `${it.eventStartDe.slice(0,4)}-${it.eventStartDe.slice(4,6)}-${it.eventStartDe.slice(6,8)}` : '';
    const endStr   = it.eventEndDe   ? `${it.eventEndDe.slice(0,4)}-${it.eventEndDe.slice(4,6)}-${it.eventEndDe.slice(6,8)}`   : startStr;
    const sport    = mapSport(it.sportCdNm || '');
    const region   = normalizeRegion(it.eventAddress || '');
    return {
      id:           nextId++,
      title:        (it.eventNm || '').replace(/'/g, "\\'"),
      sport,
      venue:        (it.eventPlaceName || it.eventAddress || '').replace(/'/g, "\\'"),
      address:      (it.eventAddress || '').replace(/'/g, "\\'"),
      region,
      start:        startStr,
      end:          endStr,
      participants: it.eventParticipantCount ? `${Number(it.eventParticipantCount).toLocaleString()}명` : '미정',
      desc:         (it.eventIntroContent || '').slice(0, 100).replace(/'/g, "\\'"),
      status:       'upcoming',
      url:          it.hmpgAdres || '',
      lat:          parseFloat(it.latitude  || '0') || 37.5665,
      lng:          parseFloat(it.longitude || '0') || 126.9780,
    };
  });

  console.log(`[fetch-events] ${autoEvents.length}개 대회 갱신 완료`);

  // data.ts 자동 수집 블록만 업데이트 (수동 입력 블록은 보존)
  const autoBlock = autoEvents.map(ev => `  {
    id:${ev.id}, title:'${ev.title}', sport:'${ev.sport}', icon:'',
    venue:'${ev.venue}', address:'${ev.address}', region:'${ev.region}',
    start:'${ev.start}', end:'${ev.end}',
    status:'upcoming' as const, participants:'${ev.participants}',
    desc:'${ev.desc}', url:'${ev.url}',
    lat:${ev.lat}, lng:${ev.lng},
  },`).join('\n');

  // 자동 수집 섹션 교체
  const updated = currentSrc.replace(
    /(\/\/ ── 자동 수집 ──)([\s\S]*?)(\/\/ ── 자동 수집 끝 ──)/,
    `$1\n${autoBlock}\n  $3`
  );

  if (updated === currentSrc) {
    console.warn('[fetch-events] data.ts 자동 수집 마커를 찾지 못했습니다. 업데이트 스킵.');
  } else {
    fs.writeFileSync(DATA_PATH, updated, 'utf-8');
    console.log('[fetch-events] data.ts 업데이트 완료');
  }
}

main().catch(err => { console.error(err); process.exit(1); });
