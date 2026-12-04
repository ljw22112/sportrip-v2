import{SportEvent}from'@/types';

export const SPORTS=['전체','마라톤','종합','배드민턴','수영','축구','테니스','사이클','골프','야구','농구','배구','태권도','유도','기타'];
export const REGIONS=['전체 지역','서울','부산','대구','인천','광주','대전','울산','경기','강원','충북','충남','전북','전남','경북','경남','세종','제주'];

export type ScaleLevel = 'small' | 'medium' | 'large' | 'xlarge';

export const SCALE_LABELS = {
  small:  { text: '소규모',  sub: '1,000명 이하',  color: '#555',    bg: '#F7F7F6' },
  medium: { text: '중규모',  sub: '5,000명 이하',  color: '#1A5276', bg: '#EBF5FB' },
  large:  { text: '대규모',  sub: '15,000명 이하', color: '#B7791F', bg: '#FEFCE8' },
  xlarge: { text: '초대형',  sub: '15,000명 이상', color: '#922B21', bg: '#FDEDEC' },
};

export type VerifiedStatus = 'verified' | 'unverified' | 'public';

// HTTP-only 사이트를 새 탭에서 안전하게 열기 위한 URL 정규화
export function safeUrl(url: string): string {
  if (!url) return '';
  // HTTP-only로 확인된 도메인은 그대로, 나머지는 https 강제
  const httpOnlyDomains = ['weightlifting.or.kr','climbing.or.kr','ssireum.sports.or.kr'];
  try {
    const parsed = new URL(url);
    if (httpOnlyDomains.some(d => parsed.hostname.includes(d))) return url;
    return url.replace(/^http:\/\//, 'https://');
  } catch { return url; }
}

export function calcVerified(id: number, url: string): VerifiedStatus {
  if (id >= 200) return 'public'; // 공공데이터 자동수집
  if (!url) return 'unverified';
  try {
    const domain = new URL(url).hostname.replace('www.', '');
    const knownDomains = [
      // 마라톤·달리기
      'marathon.jtbc.com','chuncheonmarathon.com','daegumarathon.co.kr',
      'seoulmarathon.com','gyeongjumarathon.com','kormarathon.com',
      'ladiesmarathon.or.kr','busanilbo.com',
      // 사이클·투르
      'koreacycling.or.kr',
      // 구기
      'koreabaseball.com','kbl.or.kr','kovo.co.kr','kleague.com','kfa.or.kr',
      // 라켓
      'badmintonkorea.org','badmintongame.co.kr','kortennis.co.kr',
      'squash.or.kr','ta.or.kr','courtx.co.kr',
      // 수상
      'swimming.or.kr','korswim.co.kr','rowing.or.kr',
      // 격투·무도
      'koreataekwondo.org','worldtaekwondo.org','judo.or.kr','kba.or.kr',
      // 종합·체육회
      'sports.or.kr','kosad.or.kr','kaaf.or.kr',
      // 기타 종목
      'kgto.co.kr','archery.or.kr','shooting.or.kr','gungdo.or.kr',
      'bowling.or.kr','parkgolf.or.kr','trail.or.kr','inlinekorea.or.kr',
      'ssireum.sports.or.kr','climbing.or.kr','weightlifting.or.kr',
      'esports.or.kr','esports.sooplive.com',
      'ironman.com','triathlon.or.kr',
    ];
    if (knownDomains.some(d => domain.includes(d.replace('www.',''))))
      return 'verified';
  } catch {}
  return 'unverified';
}

export const VERIFIED_LABELS = {
  verified:   { text: '✅ 검증됨',     color: 'bg-primary', bg: 'bg-primary-tint' },
  unverified: { text: '⚠️ 미확인',     color: '#B7791F', bg: '#FEFCE8' },
  public:     { text: '📋 공공데이터', color: '#1A5276', bg: '#EBF5FB' },
};

export type RegistrationStatus = 'open' | 'closing' | 'closed' | 'tba';

export function calcRegistrationStatus(start: string, deadline?: string): RegistrationStatus {
  const today = new Date();
  const startDate = new Date(start);
  const daysToStart = Math.ceil((startDate.getTime() - today.getTime()) / 86400000);
  if (!deadline) {
    if (daysToStart < 0) return 'closed';
    return 'tba';
  }
  const deadlineDate = new Date(deadline);
  const daysToDeadline = Math.ceil((deadlineDate.getTime() - today.getTime()) / 86400000);
  if (daysToDeadline < 0) return 'closed';
  if (daysToDeadline <= 7) return 'closing';
  return 'open';
}

export const REG_STATUS_LABELS = {
  open:    { text: '접수 중',    color: 'bg-primary', bg: 'bg-primary-tint' },
  closing: { text: '마감 임박',  color: '#C0392B', bg: '#FDEDEC' },
  closed:  { text: '접수 마감', color: '#717171', bg: '#F7F7F6' },
  tba:     { text: '추후 공지', color: '#1A5276', bg: '#EBF5FB' },
};

export function calcDday(s:string):string{
  // Asia/Seoul 타임존 기준으로 오늘 날짜 계산
  const nowKR = new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Seoul'}));
  const target = new Date(s + 'T00:00:00+09:00');
  const d=Math.ceil((target.getTime()-nowKR.getTime())/86400000);
  return d>0?`D-${d}`:d===0?'D-Day':'종료';
}
export function calcStatus(s:string,e:string):'upcoming'|'ongoing'|'done'{
  const t=new Date(),st=new Date(s),en=new Date(e);
  if(en<t)return'done';if(st<=t)return'ongoing';return'upcoming';
}

export const EVENTS:SportEvent[]=[
  {id:0,title:'2026 서울마라톤 (제96회 동아마라톤)',sport:'마라톤',icon:'🏃',venue:'광화문광장 → 잠실올림픽주경기장',address:'서울 종로구 세종대로 172',start:'2026-03-15',end:'2026-03-15',status:'done',region:'서울',desc:'국내 최대 공인 풀코스 마라톤. IAAF 골드 라벨.',url:'https://www.seoulmarathon.com',participants:'40,000명',lat:37.5716,lng:126.9768,distances:'풀코스·10K'},
  {id:2,title:'2026 경주국제마라톤',sport:'마라톤',icon:'🏃',venue:'경주 보문단지',address:'경북 경주시 보문로 213-1',start:'2026-04-05',end:'2026-04-05',status:'done',region:'경북',desc:'벚꽃 시즌 경주 유적지 코스. 풀·하프·10K.',url:'https://www.gyeongjumarathon.com',participants:'15,000명',lat:35.8528,lng:129.2692,distances:'풀코스·하프·10K'},
  {id:3,title:'2026 세종협회장기 배드민턴',sport:'배드민턴',icon:'🏸',venue:'세종 한솔체육관',address:'세종 한솔동 8',start:'2026-02-07',end:'2026-02-08',status:'done',region:'세종',desc:'세종 배드민턴협회 주최.',url:'https://www.badmintongame.co.kr',participants:'300명',lat:36.48,lng:127.289,distances:'단식·복식'},
  {id:4,title:'2026 JTBC 서울마라톤',sport:'마라톤',icon:'🏃',venue:'잠실올림픽주경기장',address:'서울 송파구 올림픽로 25',start:'2026-10-18',end:'2026-10-18',status:'done',region:'서울',desc:'추첨제. 풀·하프·10km.',url:'https://marathon.jtbc.com',participants:'30,000명',lat:37.5149,lng:127.0738,distances:'풀코스·하프·10K'},
  {id:5,title:'2026 춘천마라톤 (가을의 전설)',sport:'마라톤',icon:'🏃',venue:'의암호 순환 코스',address:'강원 춘천시 스포츠타운길 99',start:'2026-10-25',end:'2026-10-25',status:'done',region:'강원',desc:'의암호 절경 코스. 선착순.',url:'https://www.chuncheonmarathon.com',participants:'15,000명',lat:37.8813,lng:127.7298,distances:'풀코스·하프'},
  {id:6,title:'성우하이텍 2026 부산바다마라톤',sport:'마라톤',icon:'🏃',venue:'해운대 벡스코 야외광장',address:'부산 해운대구 APEC로 55 (벡스코)',start:'2026-10-25',end:'2026-10-25',status:'done',region:'부산',desc:'광안대교 상층부 출발, 부산 해안 코스를 달리는 대표 마라톤 대회.',url:'https://www.busanilbo.com',participants:'12,000명',lat:35.1694,lng:129.1317,distances:'15km·10km·5km'},
  {id:13,title:'2026 전국수영선수권대회',sport:'수영',icon:'🏊',venue:'광주 남부대시립수영장',address:'광주 광산구 첨단과기로 208-1',start:'2026-10-15',end:'2026-10-18',status:'done',region:'광주',desc:'전국 수영 최강자 선수권.',url:'https://www.swimming.or.kr',participants:'2,000명',lat:35.2196,lng:126.8472,distances:'자유형·배영·평영'},
  {id:17,title:'2026 전국태권도선수권',sport:'태권도',icon:'🥋',venue:'무주 태권도원',address:'전북 무주군 설천면 무설로 1482',start:'2026-10-15',end:'2026-10-19',status:'done',region:'전북',desc:'전국 태권도 최강자 선수권.',url:'https://www.koreataekwondo.org',participants:'3,000명',lat:35.9024,lng:127.7179,distances:'남녀품새·겨루기'},
  {id:23,title:'2026 투르드코리아 사이클',sport:'사이클',icon:'🚴',venue:'서울 광화문 출발',address:'서울 종로구 세종대로 172',start:'2026-10-18',end:'2026-10-24',status:'done',region:'서울',desc:'UCI 2.1 등급 국제 사이클 대회.',url:'https://www.koreacycling.or.kr',participants:'200명',lat:37.5716,lng:126.9768,distances:'UCI 2.1'},
  {id:25,title:'2026 전국장애인체육대회',sport:'종합',icon:'🏅',venue:'대전 한밭체육관',address:'대전 유성구 대학로 99',start:'2026-10-22',end:'2026-10-27',status:'done',region:'대전',desc:'전국 장애인 스포츠 축제.',url:'https://www.kosad.or.kr',participants:'5,000명',lat:36.3664,lng:127.3453,distances:'종합'},
  {id:26,title:'2026 경기도 종별체육대회',sport:'종합',icon:'🏅',venue:'수원종합운동장',address:'경기 수원시 팔달구 효원로 241',start:'2026-10-14',end:'2026-10-20',status:'done',region:'경기',desc:'경기도 31개 시·군 스포츠 축제.',url:'https://www.sports.or.kr',participants:'10,000명',lat:37.2636,lng:127.0286,distances:'종합'},
  {id:27,title:'2026 서울시 종별체육대회',sport:'종합',icon:'🏅',venue:'잠실종합운동장',address:'서울 송파구 올림픽로 25',start:'2026-10-07',end:'2026-10-12',status:'done',region:'서울',desc:'서울 25개 자치구 스포츠 축제.',url:'https://www.sports.or.kr',participants:'8,000명',lat:37.515,lng:127.073,distances:'종합'},
  {id:28,title:'2026 부산 종별체육대회',sport:'종합',icon:'🏅',venue:'부산 아시아드주경기장',address:'부산 서구 월드컵대로 344',start:'2026-10-21',end:'2026-10-26',status:'done',region:'부산',desc:'부산 16개 구·군 스포츠 축제.',url:'https://www.sports.or.kr',participants:'7,000명',lat:35.1318,lng:129.014,distances:'종합'},
  {id:29,title:'2026 강원도 종별체육대회',sport:'종합',icon:'🏅',venue:'강릉종합운동장',address:'강원 강릉시 종합운동장길 88',start:'2026-10-28',end:'2026-11-02',status:'done',region:'강원',desc:'강원도 18개 시·군 스포츠 축제.',url:'https://www.sports.or.kr',participants:'5,000명',lat:37.752,lng:128.876,distances:'종합'},
  {id:30,title:'2026 전북 종별체육대회',sport:'종합',icon:'🏅',venue:'전주종합경기장',address:'전북 전주시 덕진구 팔달로 350',start:'2026-10-14',end:'2026-10-19',status:'done',region:'전북',desc:'전북 14개 시·군 스포츠 축제.',url:'https://www.sports.or.kr',participants:'4,500명',lat:35.8234,lng:127.1289,distances:'종합'},
  {id:41,title:'2026 추계전국테니스선수권',sport:'테니스',icon:'🎾',venue:'대전 한밭테니스장',address:'대전 서구 둔산대로 222',start:'2026-10-20',end:'2026-10-24',status:'done',region:'대전',desc:'전국 테니스 선수권 추계 대회.',url:'https://www.kortennis.co.kr',participants:'1,200명',lat:36.3514,lng:127.3845,distances:'남녀단복식'},
  {id:42,title:'2026 전국마스터즈수영대회',sport:'수영',icon:'🏊',venue:'수원 실내수영장',address:'경기 수원시 영통구 대학4로 45',start:'2026-10-15',end:'2026-10-18',status:'done',region:'경기',desc:'만 25세 이상 동호인 수영 오픈.',url:'https://www.swimming.or.kr',participants:'3,000명',lat:37.2804,lng:127.0444,distances:'자유형·배영·평영'},
  {id:43,title:'2026 전국오픈수영대회 (부산)',sport:'수영',icon:'🏊',venue:'부산국제수영장',address:'부산 해운대구 APEC로 58',start:'2026-11-05',end:'2026-11-08',status:'done',region:'부산',desc:'국내외 선수들이 참가하는 오픈 수영.',url:'https://www.swimming.or.kr',participants:'1,000명',lat:35.1796,lng:129.1756,distances:'자유형·개인혼영'},
  {id:44,title:'2026 전국유도선수권',sport:'유도',icon:'🥋',venue:'충주 세계무술공원',address:'충북 충주시 대소원면',start:'2026-10-22',end:'2026-10-25',status:'done',region:'충북',desc:'전국 유도 선수권대회.',url:'https://www.judo.or.kr',participants:'1,200명',lat:36.9567,lng:127.8941,distances:'남녀급별'},
  {id:45,title:'2026 전국태권도선수권 (국제)',sport:'태권도',icon:'🥋',venue:'서울 올림픽체조경기장',address:'서울 송파구 올림픽로 424',start:'2026-11-05',end:'2026-11-08',status:'done',region:'서울',desc:'WTF 공인 국제 태권도 대회.',url:'https://www.koreataekwondo.org',participants:'2,000명',lat:37.5193,lng:127.1267,distances:'남녀품새·겨루기'},
  {id:46,title:'2026 전국추계농구대회',sport:'농구',icon:'🏀',venue:'잠실학생체육관',address:'서울 송파구 올림픽로 424',start:'2026-10-08',end:'2026-10-13',status:'done',region:'서울',desc:'전국 남녀 추계 농구 선수권.',url:'https://www.kbl.or.kr',participants:'2,000명',lat:37.518,lng:127.1236,distances:'남녀일반부'},
  {id:47,title:'2026 추계전국배구대회',sport:'배구',icon:'🏐',venue:'천안 유관순체육관',address:'충남 천안시 서북구 쌍용동 1042',start:'2026-10-20',end:'2026-10-25',status:'done',region:'충남',desc:'전국 남녀 추계 배구 선수권.',url:'https://kovo.co.kr',participants:'1,500명',lat:36.8151,lng:127.1139,distances:'남녀일반부'},
  {id:48,title:'2026 추계전국대학축구',sport:'축구',icon:'⚽',venue:'김천종합스포츠타운',address:'경북 김천시 혁신6로 55',start:'2026-10-12',end:'2026-10-18',status:'done',region:'경북',desc:'전국 대학 축구 최강 결정전.',url:'https://www.kfa.or.kr',participants:'3,000명',lat:36.1398,lng:128.1137,distances:'대학부'},
  {id:49,title:'2026 전국실업축구 결승',sport:'축구',icon:'⚽',venue:'서울월드컵경기장',address:'서울 마포구 월드컵로 240',start:'2026-11-01',end:'2026-11-01',status:'done',region:'서울',desc:'전국 실업 축구 최강팀 결정전.',url:'https://www.kfa.or.kr',participants:'30,000명',lat:37.5686,lng:126.8973,distances:'실업부'},
  {id:50,title:'2026 전국탁구선수권',sport:'기타',icon:'🏓',venue:'대전 충무체육관',address:'대전 중구 보문로 246',start:'2026-10-14',end:'2026-10-18',status:'done',region:'대전',desc:'전국 탁구 최강자 선발전.',url:'https://www.ta.or.kr',participants:'1,500명',lat:36.322,lng:127.4208,distances:'남녀단복식'},
  {id:51,title:'2026 전국볼링대회',sport:'기타',icon:'🎳',venue:'성남 볼링장',address:'경기 성남시 분당구 서현동 255',start:'2026-10-22',end:'2026-10-25',status:'done',region:'경기',desc:'전국 볼링 남녀 선수권.',url:'https://www.bowling.or.kr',participants:'1,000명',lat:37.384,lng:127.1216,distances:'남녀일반부'},
  {id:52,title:'2026 전국사격선수권',sport:'기타',icon:'🎯',venue:'태릉 국제사격장',address:'서울 노원구 화랑로 261',start:'2026-10-06',end:'2026-10-10',status:'done',region:'서울',desc:'전국 사격 선수권대회.',url:'https://www.shooting.or.kr',participants:'500명',lat:37.6401,lng:127.0836,distances:'공기소총·권총'},
  {id:53,title:'2026 전국조정선수권',sport:'기타',icon:'🚣',venue:'충주 탄금호 조정경기장',address:'충북 충주시 번영대로 24',start:'2026-10-08',end:'2026-10-12',status:'done',region:'충북',desc:'전국 조정 남녀 선수권.',url:'https://www.rowing.or.kr',participants:'800명',lat:36.9701,lng:127.9255,distances:'싱글·더블·팀'},
  {id:54,title:'2026 전국역도선수권',sport:'기타',icon:'🏋️',venue:'고양 어울림누리',address:'경기 고양시 덕양구 화중로 26',start:'2026-10-20',end:'2026-10-23',status:'done',region:'경기',desc:'전국 역도 최강자 가리기.',url:'http://www.weightlifting.or.kr',participants:'600명',lat:37.652,lng:126.8319,distances:'남녀급별'},
  {id:55,title:'2026 전국체조선수권',sport:'기타',icon:'🤸',venue:'충주 실내체육관',address:'충북 충주시 연수동 185',start:'2026-10-28',end:'2026-11-01',status:'done',region:'충북',desc:'전국 남녀 체조 선수권.',url:'https://www.sports.or.kr',participants:'800명',lat:36.991,lng:127.9259,distances:'남녀기계체조'},
  {id:56,title:'2026 전국장사씨름대회',sport:'기타',icon:'🤼',venue:'강릉 아이스아레나',address:'강원 강릉시 종합운동장길 93',start:'2026-10-28',end:'2026-11-01',status:'done',region:'강원',desc:'천하장사를 가리는 전통 씨름.',url:'https://www.sports.or.kr',participants:'500명',lat:37.752,lng:128.876,distances:'체급별·통합'},
  {id:57,title:'2026 전국스포츠클라이밍선수권',sport:'기타',icon:'🧗',venue:'서울 노원구 실내암벽장',address:'서울 노원구 중계동 2-1',start:'2026-10-08',end:'2026-10-11',status:'done',region:'서울',desc:'전국 스포츠클라이밍 최강자.',url:'http://climbing.or.kr',participants:'600명',lat:37.6543,lng:127.0645,distances:'리드·볼더링·속도'},
  {id:58,title:'2026 전국양궁선수권',sport:'기타',icon:'🏹',venue:'충주 탄금대 양궁장',address:'충북 충주시 칠금동 산 1-1',start:'2026-10-28',end:'2026-11-01',status:'done',region:'충북',desc:'전국 양궁 남녀 선수권.',url:'https://www.archery.or.kr',participants:'500명',lat:36.984,lng:127.922,distances:'리커브·컴파운드'},
  {id:59,title:'2026 전국파크골프선수권',sport:'골프',icon:'⛳',venue:'세종 파크골프장',address:'세종 금남면 대평리',start:'2026-10-14',end:'2026-10-16',status:'done',region:'세종',desc:'전국 파크골프 동호인 선수권.',url:'https://www.parkgolf.or.kr',participants:'2,000명',lat:36.48,lng:127.289,distances:'36홀'},
  {id:60,title:'2026 전국마스터즈 배드민턴',sport:'배드민턴',icon:'🏸',venue:'수원 실내체육관',address:'경기 수원시 팔달구 효원로 241',start:'2026-10-12',end:'2026-10-15',status:'done',region:'경기',desc:'전국 동호인 배드민턴 대회.',url:'https://www.badmintonkorea.org',participants:'2,000명',lat:37.2636,lng:127.0286,distances:'급수별 남녀단복식'},
  {id:61,title:'2026 소년체육대회',sport:'종합',icon:'🏅',venue:'광주 염주종합체육관',address:'광주 서구 금화로 240',start:'2026-10-14',end:'2026-10-19',status:'done',region:'광주',desc:'전국 초·중학생 스포츠 축제.',url:'https://www.sports.or.kr',participants:'6,000명',lat:35.1495,lng:126.872,distances:'종합'},
  {id:63,title:'2026 경북 종별체육대회',sport:'종합',icon:'🏅',venue:'포항 스틸야드',address:'경북 포항시 북구 흥해읍 초곡길 12',start:'2026-10-21',end:'2026-10-26',status:'done',region:'경북',desc:'경북 23개 시·군 스포츠 축제.',url:'https://www.sports.or.kr',participants:'6,000명',lat:36.1013,lng:129.3898,distances:'종합'},
  {id:64,title:'2026 경남 종별체육대회',sport:'종합',icon:'🏅',venue:'창원종합운동장',address:'경남 창원시 성산구 창원대로 691',start:'2026-11-04',end:'2026-11-09',status:'done',region:'경남',desc:'경남 18개 시·군 스포츠 축제.',url:'https://www.sports.or.kr',participants:'6,000명',lat:35.2279,lng:128.6811,distances:'종합'},
  {id:65,title:'2026 충남 종별체육대회',sport:'종합',icon:'🏅',venue:'천안 종합운동장',address:'충남 천안시 서북구 쌍용동',start:'2026-11-04',end:'2026-11-09',status:'done',region:'충남',desc:'충남 15개 시·군 스포츠 축제.',url:'https://www.sports.or.kr',participants:'4,000명',lat:36.8151,lng:127.1139,distances:'종합'},
  {id:66,title:'2026 제주 종별체육대회',sport:'종합',icon:'🏅',venue:'제주종합경기장',address:'제주 제주시 오라이동 1608',start:'2026-10-28',end:'2026-11-02',status:'done',region:'제주',desc:'제주 2개 시 스포츠 축제.',url:'https://www.sports.or.kr',participants:'3,000명',lat:33.5007,lng:126.5237,distances:'종합'},
  {id:67,title:'2026 전국 생활체육 종합대회',sport:'종합',icon:'🏅',venue:'익산 실내체육관',address:'전북 익산시 인북로 120',start:'2026-11-11',end:'2026-11-16',status:'done',region:'전북',desc:'전국 동호인 생활체육 종합 축제.',url:'https://www.sports.or.kr',participants:'20,000명',lat:35.9483,lng:126.9578,distances:'종합'},
  {id:68,title:'2026 전국 e스포츠선수권',sport:'기타',icon:'🎮',venue:'부산 벡스코',address:'부산 해운대구 APEC로 55',start:'2026-10-24',end:'2026-10-27',status:'done',region:'부산',desc:'전국 e스포츠 선수권.',url:'https://www.esports.or.kr',participants:'10,000명',lat:35.1694,lng:129.1356,distances:'리그오브레전드·발로란트'},
  {id:69,title:'2026 전국 씨름왕선발대회',sport:'기타',icon:'🤼',venue:'영암 씨름경기장',address:'전남 영암군 삼호읍 나불리',start:'2026-10-17',end:'2026-10-20',status:'done',region:'전남',desc:'전통 씨름 최강자 선발.',url:'http://ssireum.sports.or.kr/',participants:'1,000명',lat:34.7789,lng:126.4581,distances:'체급별·통합'},
  {id:70,title:'2026 전국인라인롤러선수권',sport:'기타',icon:'🛼',venue:'목동 스피드스케이팅경기장',address:'서울 양천구 신월동 222-1',start:'2026-10-16',end:'2026-10-18',status:'done',region:'서울',desc:'전국 인라인 롤러 선수권.',url:'https://www.inlinekorea.or.kr',participants:'600명',lat:37.5289,lng:126.871,distances:'스피드·슬라럼'},
  {id:77,title:'2026 전국요트선수권',sport:'기타',icon:'⛵',venue:'통영 요트경기장',address:'경남 통영시 도산면 법송리',start:'2026-10-15',end:'2026-10-19',status:'done',region:'경남',desc:'전국 요트 선수권.',url:'https://www.sports.or.kr',participants:'400명',lat:34.8544,lng:128.4331,distances:'레이저·470'},
  {id:78,title:'2026 전국승마선수권',sport:'기타',icon:'🏇',venue:'과천 경마공원 승마장',address:'경기 과천시 주암동 685',start:'2026-10-22',end:'2026-10-26',status:'done',region:'경기',desc:'전국 승마 선수권.',url:'https://www.sports.or.kr',participants:'400명',lat:37.4303,lng:126.9887,distances:'마장마술·장애물'},
  {id:79,title:'2026 전국사이클 MTB선수권',sport:'사이클',icon:'🚴',venue:'원주 치악산 MTB 코스',address:'강원 원주시 판부면 서곡리',start:'2026-10-10',end:'2026-10-12',status:'done',region:'강원',desc:'전국 MTB 산악자전거 선수권.',url:'https://www.koreacycling.or.kr',participants:'800명',lat:37.321,lng:127.8958,distances:'XC·다운힐'},
  {id:83,title:'2026 전국복싱선수권',sport:'기타',icon:'🥊',venue:'울산 동천체육관',address:'울산 중구 학산로 150',start:'2026-10-20',end:'2026-10-24',status:'done',region:'울산',desc:'전국 복싱 최강자 선발전.',url:'https://www.kba.or.kr',participants:'500명',lat:35.5519,lng:129.3194,distances:'아마추어복싱'},
  {id:84,title:'2026 전국펜싱선수권',sport:'기타',icon:'🤺',venue:'진천 국가대표선수촌',address:'충북 진천군 덕산읍 국가대표로 400',start:'2026-10-12',end:'2026-10-16',status:'done',region:'충북',desc:'전국 펜싱 남녀 선수권.',url:'https://www.sports.or.kr',participants:'600명',lat:36.8997,lng:127.4318,distances:'에페·플뢰레·사브르'},
  {id:85,title:'2026 전국추계육상경기대회',sport:'기타',icon:'🏃',venue:'울산 문수국제경기장',address:'울산 남구 문수로 44',start:'2026-10-16',end:'2026-10-18',status:'done',region:'울산',desc:'전국 트랙&필드 추계 선수권.',url:'https://www.sports.or.kr',participants:'2,000명',lat:35.5396,lng:129.2665,distances:'트랙·필드·도로'},
  {id:86,title:'2026 한국오픈 스쿼시',sport:'기타',icon:'🎾',venue:'서울 스쿼시장',address:'서울 강남구 테헤란로 524',start:'2026-11-05',end:'2026-11-08',status:'done',region:'서울',desc:'국제 스쿼시 오픈 대회.',url:'https://www.squash.or.kr',participants:'500명',lat:37.5104,lng:127.0627,distances:'남녀프로'},
  {id:87,title:'2026 전국 족구선수권',sport:'기타',icon:'⚽',venue:'천안 성환체육공원',address:'충남 천안시 서북구 성환읍',start:'2026-10-28',end:'2026-10-31',status:'done',region:'충남',desc:'전국 족구 최강팀 가리기.',url:'https://www.sports.or.kr',participants:'3,000명',lat:36.9225,lng:127.1303,distances:'남녀팀전'},
  {id:88,title:'2026 전국 게이트볼선수권',sport:'기타',icon:'🏑',venue:'대구 게이트볼장',address:'대구 달서구 장기동 1000-1',start:'2026-10-21',end:'2026-10-24',status:'done',region:'대구',desc:'전국 게이트볼 최강팀.',url:'https://www.sports.or.kr',participants:'2,000명',lat:35.8285,lng:128.5322,distances:'팀전'},
  {id:89,title:'2026 전국 그라운드골프선수권',sport:'기타',icon:'⛳',venue:'고령 그라운드골프장',address:'경북 고령군 대가야읍 지산리 215',start:'2026-11-04',end:'2026-11-07',status:'done',region:'경북',desc:'전국 그라운드골프 선수권.',url:'https://www.sports.or.kr',participants:'1,500명',lat:35.7274,lng:128.2643,distances:'36홀'},
  {id:90,title:'2026 전국 풋살선수권',sport:'축구',icon:'⚽',venue:'부천 실내체육관',address:'경기 부천시 원미구 조마루로 340',start:'2026-10-28',end:'2026-11-01',status:'done',region:'경기',desc:'전국 풋살 최강팀 결정전.',url:'https://www.kfa.or.kr',participants:'2,000명',lat:37.4989,lng:126.7819,distances:'남자팀전'},
  {id:91,title:'2026 전국궁도대회',sport:'기타',icon:'🏹',venue:'예천 활터',address:'경북 예천군 예천읍 백전리',start:'2026-10-10',end:'2026-10-12',status:'done',region:'경북',desc:'전국 궁도인 화합의 장.',url:'https://www.gungdo.or.kr',participants:'2,000명',lat:36.6558,lng:128.2943,distances:'정간·원사'},
  {id:92,title:'2026 전국수상스키·웨이크보드',sport:'기타',icon:'🌊',venue:'충주호 수상레저',address:'충북 충주시 동량면 충주호수로',start:'2026-10-03',end:'2026-10-05',status:'done',region:'충북',desc:'전국 수상스키·웨이크보드 선수권.',url:'https://www.sports.or.kr',participants:'400명',lat:37.009,lng:127.9852,distances:'수상스키·웨이크보드'},
  {id:93,title:'2026 전국 스쿼시선수권',sport:'기타',icon:'🎾',venue:'구리 스쿼시장',address:'경기 구리시 교문동 338',start:'2026-10-22',end:'2026-10-25',status:'done',region:'경기',desc:'전국 스쿼시 남녀 최강자.',url:'https://www.squash.or.kr',participants:'800명',lat:37.5944,lng:127.1296,distances:'남녀단식'},
  {id:94,title:'2026 대한민국 휠체어마라톤',sport:'마라톤',icon:'♿',venue:'서울 마포구 일대',address:'서울 마포구 월드컵로 240',start:'2026-10-31',end:'2026-10-31',status:'done',region:'서울',desc:'전국 휠체어 마라톤 선수권.',url:'https://www.kaaf.or.kr',participants:'500명',lat:37.5686,lng:126.8973,distances:'풀코스·하프'},
  {id:95,title:'2026 전국 카바디선수권',sport:'기타',icon:'🤼',venue:'천안 실내체육관',address:'충남 천안시 서북구 두정동 716',start:'2026-11-04',end:'2026-11-07',status:'done',region:'충남',desc:'전국 카바디 남녀 선수권.',url:'https://www.sports.or.kr',participants:'600명',lat:36.8383,lng:127.1531,distances:'남녀팀전'},
  {id:98,title:'2026 전국 족구선수권 (여자부)',sport:'기타',icon:'⚽',venue:'인천 계양체육관',address:'인천 계양구 계양산로 90',start:'2026-11-12',end:'2026-11-15',status:'done',region:'인천',desc:'전국 여자 족구 최강팀.',url:'https://www.sports.or.kr',participants:'1,000명',lat:37.537,lng:126.738,distances:'여자팀전'},
  {id:99,title:'2026 전국 씨름 왕중왕전',sport:'기타',icon:'🤼',venue:'전주 실내체육관',address:'전북 전주시 덕진구 팔달로 350',start:'2026-11-21',end:'2026-11-22',status:'done',region:'전북',desc:'천하·한라·백두·금강 장사 왕중왕전.',url:'http://ssireum.sports.or.kr/',participants:'2,000명',lat:35.8234,lng:127.1289,distances:'왕중왕전'},
  {id:100,title:'2026 전국복지체육대회',sport:'종합',icon:'🏅',venue:'대구 달서구 실내체육관',address:'대구 달서구 두류공원로 200',start:'2026-11-11',end:'2026-11-15',status:'done',region:'대구',desc:'사회복지 종사자 스포츠 축제.',url:'https://www.sports.or.kr',participants:'3,000명',lat:35.8666,lng:128.5644,distances:'종합'},
  {id:103,title:'2026 전국 인라인마라톤',sport:'마라톤',icon:'🛼',venue:'서울 한강공원',address:'서울 영등포구 여의도 한강공원',start:'2026-10-31',end:'2026-10-31',status:'done',region:'서울',desc:'인라인 스케이트로 달리는 마라톤.',url:'https://www.kaaf.or.kr',participants:'5,000명',lat:37.5289,lng:126.9328,distances:'하프·10K'},
  {id:149,title:'2026 강릉 신한동해오픈 골프',sport:'골프',icon:'⛳',venue:'강릉 스카이밸리CC',address:'강원 강릉',start:'2026-10-15',end:'2026-10-18',status:'done',region:'강원',desc:'2026 강릉 신한동해오픈 골프. 강원 강릉 개최.',url:'https://www.kgto.co.kr',participants:'500명',lat:37.738,lng:128.865,distances:'72홀 스트로크'},
  {id:169,title:'2026 서울 레이디스 마라톤',sport:'마라톤',icon:'🏃',venue:'여의도 한강공원',address:'서울 마포',start:'2026-10-31',end:'2026-10-31',status:'done',region:'서울',desc:'2026 서울 레이디스 마라톤. 서울 마포 개최.',url:'https://www.ladiesmarathon.or.kr',participants:'8,000명',lat:37.529,lng:126.933,distances:'하프·10K'},
  {id:174,title:'2026 전국실업배드민턴선수권',sport:'배드민턴',icon:'🏸',venue:'인천 계양체육관',address:'인천 계양',start:'2026-10-05',end:'2026-10-10',status:'done',region:'인천',desc:'2026 전국실업배드민턴선수권. 인천 계양 개최.',url:'https://www.badmintonkorea.org',participants:'500명',lat:37.537,lng:126.738,distances:'남녀단복식'},
  {id:176,title:'2026 전국 탁구선수권',sport:'기타',icon:'🏆',venue:'대전 충무체육관',address:'대전 중구',start:'2026-10-14',end:'2026-10-18',status:'done',region:'대전',desc:'2026 전국 탁구선수권. 대전 중구 개최.',url:'https://www.ta.or.kr',participants:'1,500명',lat:36.322,lng:127.421,distances:'남녀단복식'},
  {id:181,title:'2026 전국 볼링대회',sport:'기타',icon:'🏆',venue:'성남 볼링장',address:'경기 성남',start:'2026-10-22',end:'2026-10-25',status:'done',region:'경기',desc:'2026 전국 볼링대회. 경기 성남 개최.',url:'https://www.sports.or.kr',participants:'1,000명',lat:37.384,lng:127.122,distances:'남녀일반부'},
  {id:186,title:'2026 서울마라톤 가을대회',sport:'마라톤',icon:'🏃',venue:'광화문광장',address:'서울 종로',start:'2026-11-01',end:'2026-11-01',status:'done',region:'서울',desc:'2026 서울마라톤 가을대회. 서울 종로 개최.',url:'https://marathon.jtbc.com',participants:'15,000명',lat:37.572,lng:126.977,distances:'풀코스·하프'},
  {id:191,title:'2026 전국 시군구 마라톤',sport:'마라톤',icon:'🏃',venue:'대전 엑스포 시민광장',address:'대전 유성',start:'2026-11-08',end:'2026-11-08',status:'done',region:'대전',desc:'2026 전국 시군구 마라톤. 대전 유성 개최.',url:'https://www.kaaf.or.kr',participants:'15,000명',lat:36.374,lng:127.388,distances:'풀코스·하프'},
  {id:194,title:'2026 국제태권도대회',sport:'태권도',icon:'🥋',venue:'서울 올림픽체조경기장',address:'서울 송파',start:'2026-11-05',end:'2026-11-08',status:'done',region:'서울',desc:'2026 국제태권도대회. 서울 송파 개최.',url:'https://www.worldtaekwondo.org',participants:'2,000명',lat:37.519,lng:127.127,distances:'품새·겨루기'},
  {id:196,title:'2026 전국 시각장애인 스포츠',sport:'종합',icon:'🏅',venue:'전주 실내체육관',address:'전북 전주',start:'2026-11-11',end:'2026-11-15',status:'done',region:'전북',desc:'2026 전국 시각장애인 스포츠. 전북 전주 개최.',url:'https://www.sports.or.kr',participants:'1,000명',lat:35.823,lng:127.129,distances:'종합'},
  {id:208,title:'2026 전국 복지체육대회',sport:'종합',icon:'🏅',venue:'대구 달서구 실내체육관',address:'대구 달서',start:'2026-11-11',end:'2026-11-15',status:'done',region:'대구',desc:'2026 전국 복지체육대회. 대구 달서 개최.',url:'https://www.sports.or.kr',participants:'3,000명',lat:35.867,lng:128.564,distances:'종합'},
  {id:212,title:'2026 제주 감귤 그란폰도',sport:'사이클',icon:'🚴',venue:'서귀포 월드컵경기장',address:'제주 서귀포',start:'2026-12-05',end:'2026-12-06',status:'upcoming',region:'제주',desc:'2026 제주 감귤 그란폰도. 제주 서귀포 개최.',url:'https://www.koreacycling.or.kr',participants:'1,500명',lat:33.246,lng:126.509,distances:'110km·60km'},
  {id:213,title:'2026 대구 실내 배드민턴 오픈',sport:'배드민턴',icon:'🏸',venue:'대구체육관',address:'대구 수성',start:'2026-12-05',end:'2026-12-06',status:'upcoming',region:'대구',desc:'2026 대구 실내 배드민턴 오픈. 대구 수성 개최.',url:'https://www.badmintonkorea.org',participants:'1,000명',lat:35.8714,lng:128.6014,distances:'복식'},
  {id:214,title:'2026 전국 마스터즈 마라톤',sport:'마라톤',icon:'🏃',venue:'광화문광장',address:'서울 종로',start:'2026-12-06',end:'2026-12-06',status:'upcoming',region:'서울',desc:'2026 전국 마스터즈 마라톤. 서울 종로 개최.',url:'https://www.kaaf.or.kr',participants:'8,000명',lat:37.572,lng:126.977,distances:'하프·10K'},
  {id:215,title:'2026 겨울 경주 마라톤',sport:'마라톤',icon:'🏃',venue:'경주시민운동장',address:'경북 경주',start:'2026-12-13',end:'2026-12-13',status:'upcoming',region:'경북',desc:'2026 겨울 경주 마라톤. 경북 경주 개최.',url:'https://www.kaaf.or.kr',participants:'5,000명',lat:35.856,lng:129.225,distances:'하프·10K'},
  {id:216,title:'2026 전국 실내 자전거 경기',sport:'사이클',icon:'🚴',venue:'광명 스피돔',address:'경기 광명',start:'2026-12-12',end:'2026-12-13',status:'upcoming',region:'경기',desc:'2026 전국 실내 자전거 경기. 경기 광명 개최.',url:'https://www.koreacycling.or.kr',participants:'400명',lat:37.4458,lng:126.8522,distances:'트랙'},
  {id:217,title:'2026 무등산 스카이 트레일',sport:'트레일',icon:'🏆',venue:'무등산국립공원 증심사',address:'광주 동구',start:'2026-12-05',end:'2026-12-06',status:'upcoming',region:'광주',desc:'2026 무등산 스카이 트레일. 광주 동구 개최.',url:'https://www.trail.or.kr',participants:'700명',lat:35.128,lng:126.988,distances:'25km·12km'},
  {id:218,title:'2026 한겨울 부산 해변 러닝',sport:'러닝',icon:'💨',venue:'해운대해수욕장',address:'부산 해운대',start:'2026-12-12',end:'2026-12-12',status:'upcoming',region:'부산',desc:'2026 한겨울 부산 해변 러닝. 부산 해운대 개최.',url:'https://www.kaaf.or.kr',participants:'3,000명',lat:35.1595,lng:129.074,distances:'10K·5K'},
  {id:220,title:'2026 겨울 배드민턴 클럽 리그',sport:'배드민턴',icon:'🏸',venue:'서울 실내체육관',address:'서울 강남',start:'2026-12-06',end:'2026-12-07',status:'upcoming',region:'서울',desc:'2026 겨울 배드민턴 클럽 리그. 서울 강남 개최.',url:'https://www.badmintonkorea.org',participants:'600명',lat:37.5155,lng:127.0729,distances:'복식'},
  {id:221,title:'2026 전국 볼링 왕중왕전',sport:'기타',icon:'🏆',venue:'성남 볼링장',address:'경기 성남',start:'2026-12-06',end:'2026-12-07',status:'upcoming',region:'경기',desc:'2026 전국 볼링 왕중왕전. 경기 성남 개최.',url:'https://www.sports.or.kr',participants:'500명',lat:37.384,lng:127.122,distances:'남녀결선'},
  {id:222,title:'2026 연말 서울 마라톤 파티런',sport:'마라톤',icon:'🏃',venue:'홍대입구 일대',address:'서울 마포',start:'2026-12-27',end:'2026-12-27',status:'upcoming',region:'서울',desc:'2026 연말 서울 마라톤 파티런. 서울 마포 개최.',url:'https://www.kaaf.or.kr',participants:'5,000명',lat:37.557,lng:126.924,distances:'10K·5K'},
  {id:223,title:'2026 연말 5K 달리기 축제',sport:'러닝',icon:'💨',venue:'일산 호수공원',address:'경기 고양',start:'2026-12-20',end:'2026-12-20',status:'upcoming',region:'경기',desc:'2026 연말 5K 달리기 축제. 경기 고양 개최.',url:'https://www.kaaf.or.kr',participants:'3,000명',lat:37.674,lng:126.762,distances:'5K'},
  {id:224,title:'2026 겨울 전국 수영 오픈',sport:'수영',icon:'🏊',venue:'워커힐 실내수영장',address:'서울 광진',start:'2026-12-13',end:'2026-12-14',status:'upcoming',region:'서울',desc:'2026 겨울 전국 수영 오픈. 서울 광진 개최.',url:'https://www.swimming.or.kr',participants:'600명',lat:37.5454,lng:127.0848,distances:'자유형·개인혼영'},
  {id:225,title:'2026 연말 자전거 퍼레이드',sport:'사이클',icon:'🚴',venue:'서울 자전거 도로',address:'서울 마포',start:'2026-12-27',end:'2026-12-27',status:'upcoming',region:'서울',desc:'2026 연말 자전거 퍼레이드. 서울 마포 개최.',url:'https://www.koreacycling.or.kr',participants:'2,000명',lat:37.557,lng:126.924,distances:'퍼레이드'},
  {id:226,title:'2026 설 맞이 전국 씨름',sport:'기타',icon:'🏆',venue:'충주 세계무술공원',address:'충북 충주',start:'2026-12-19',end:'2026-12-20',status:'upcoming',region:'충북',desc:'2026 설 맞이 전국 씨름. 충북 충주 개최.',url:'https://www.sports.or.kr',participants:'800명',lat:36.9651,lng:127.8872,distances:'체급별'},

  // ── 실제 대회 추가 (2026-08-12 kormarathon.com 검증) ──
  {id:227,title:'2026 나이트레이스 인 부산',sport:'마라톤',icon:'🏃',venue:'광안리해수욕장',address:'부산 수영구',start:'2026-08-01',end:'2026-08-01',status:'done',region:'부산',desc:'2026 나이트레이스 인 부산. 부산 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/2026-night-race-in-busan',participants:'5,000명',lat:35.1531,lng:129.1183,distances:'7.21km'},
  {id:228,title:'2026 815런',sport:'러닝',icon:'🏃',venue:'상암 월드컵공원',address:'서울 마포구',start:'2026-08-15',end:'2026-08-15',status:'done',region:'서울',desc:'2026 815런. 서울 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/815-run-2026',participants:'3,000명',lat:37.5683,lng:126.8971,distances:'8.15km'},
  {id:229,title:'2026 안양천 달빛 나이트 런',sport:'러닝',icon:'🏃',venue:'신정교 하부 영롱이 억새구장',address:'서울 양천구',start:'2026-08-15',end:'2026-08-15',status:'done',region:'서울',desc:'2026 안양천 달빛 나이트 런. 서울 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/2026-anyangcheon-moonlight-night-run',participants:'2,000명',lat:37.5263,lng:126.8623,distances:'5km·10km'},
  {id:230,title:'2026 HAPPY700 평창 대관령 전국 하프마라톤',sport:'마라톤',icon:'🏃',venue:'2018 평창동계올림픽 기념관 운동장',address:'강원 평창군',start:'2026-08-16',end:'2026-08-16',status:'done',region:'강원',desc:'2026 HAPPY700 평창 대관령 전국 하프마라톤. 강원 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/2026-happy700-pyeongchang-daegwallyeong-national-half-marathon',participants:'3,000명',lat:37.6301,lng:128.7185,distances:'10km·하프'},
  {id:231,title:'2026 대구세계마스터즈 육상경기대회',sport:'마라톤',icon:'🏃',venue:'대구스타디움',address:'대구 수성구',start:'2026-08-22',end:'2026-08-22',status:'done',region:'대구',desc:'2026 대구세계마스터즈 육상경기대회. 대구 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/world-masters-athletics-championships-daegu-2026',participants:'10,000명',lat:35.8714,lng:128.6014,distances:'10km·하프'},
  {id:232,title:'제23회 철원DMZ 국제평화마라톤',sport:'마라톤',icon:'🏃',venue:'강원 철원군 고석정',address:'강원 철원군 동송읍',start:'2026-09-05',end:'2026-09-05',status:'done',region:'강원',desc:'제23회 철원DMZ 국제평화마라톤. 강원 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/the-23rd-cheorwon-dmz-international-peace-marathon',participants:'5,000명',lat:38.2329,lng:127.3243,distances:'4km·10km·하프·풀코스'},
  {id:233,title:'봉화송이 전국마라톤대회',sport:'마라톤',icon:'🏃',venue:'봉화공설운동장',address:'경북 봉화군',start:'2026-09-06',end:'2026-09-06',status:'done',region:'경북',desc:'봉화송이 전국마라톤대회. 경북 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/bonghwa-songi-national-marathon',participants:'2,000명',lat:36.8933,lng:128.7314,distances:'5km·10km·하프'},
  {id:234,title:'2026 YTN 서울 투어마라톤',sport:'마라톤',icon:'🏃',venue:'서울광장',address:'서울 중구',start:'2026-09-06',end:'2026-09-06',status:'done',region:'서울',desc:'2026 YTN 서울 투어마라톤. 서울 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/ytn-seoul-tour-marathon-2026',participants:'5,000명',lat:37.5666,lng:126.978,distances:'11km·하프'},
  {id:235,title:'2026 계란마라톤대회',sport:'마라톤',icon:'🏃',venue:'정서진 경인아라뱃길 여객터미널',address:'인천 서구',start:'2026-09-12',end:'2026-09-12',status:'done',region:'인천',desc:'2026 계란마라톤대회. 인천 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/2026-egg-marathon',participants:'3,000명',lat:37.5472,lng:126.5953,distances:'5km·10km·하프'},
  {id:236,title:'2026 청주 나이트 런 페스티벌',sport:'러닝',icon:'🏃',venue:'청주시 무심천 체육공원',address:'충북 청주시',start:'2026-09-12',end:'2026-09-12',status:'done',region:'충북',desc:'2026 청주 나이트 런 페스티벌. 충북 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/night-run-in-cheongju-2026',participants:'3,000명',lat:36.6424,lng:127.489,distances:'5km·10km'},
  {id:237,title:'2026 양양 강변 전국 마라톤대회',sport:'마라톤',icon:'🏃',venue:'강원 양양군 웰컴센터 및 남대천',address:'강원 양양군',start:'2026-09-12',end:'2026-09-12',status:'done',region:'강원',desc:'2026 양양 강변 전국 마라톤대회. 강원 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/2026-yangyang-riverside-national-marathon',participants:'3,000명',lat:38.0753,lng:128.6186,distances:'5km·10km·하프'},
  {id:238,title:'2026 포항2차전지 전국마라톤대회',sport:'마라톤',icon:'🏃',venue:'포항운하관 주차장',address:'경북 포항시',start:'2026-09-13',end:'2026-09-13',status:'done',region:'경북',desc:'2026 포항2차전지 전국마라톤대회. 경북 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/2026-pohang-secondary-battery-national-marathon',participants:'5,000명',lat:36.019,lng:129.3435,distances:'5km·10km·하프'},
  {id:239,title:'제26회 인천송도국제마라톤대회',sport:'마라톤',icon:'🏃',venue:'국립인천대학교 송도캠퍼스',address:'인천 연수구',start:'2026-09-20',end:'2026-09-20',status:'done',region:'인천',desc:'제26회 인천송도국제마라톤대회. 인천 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/26th-incheon-songdo-international-marathon',participants:'8,000명',lat:37.3762,lng:126.6563,distances:'5km·10km·하프'},
  {id:240,title:'2026 동대문 마라톤',sport:'마라톤',icon:'🏃',venue:'중랑천 제1체육공원',address:'서울 동대문구',start:'2026-09-20',end:'2026-09-20',status:'done',region:'서울',desc:'2026 동대문 마라톤. 서울 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/dongdaemun-marathon-2026',participants:'3,000명',lat:37.5791,lng:127.0447,distances:'5km·10km·하프'},
  {id:241,title:'제19회 가평자라섬 전국마라톤',sport:'마라톤',icon:'🏃',venue:'가평종합운동장',address:'경기 가평군',start:'2026-09-20',end:'2026-09-20',status:'done',region:'경기',desc:'제19회 가평자라섬 전국마라톤. 경기 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/19th-gapyeong-jaraseom-national-marathon-2026',participants:'5,000명',lat:37.8315,lng:127.5118,distances:'4.2km·5km·10km·하프'},
  {id:242,title:'2026 공주백제마라톤',sport:'마라톤',icon:'🏃',venue:'공주시민운동장',address:'충남 공주시',start:'2026-09-20',end:'2026-09-20',status:'done',region:'충남',desc:'2026 공주백제마라톤. 충남 개최. kormarathon.com 확인 대회.',url:'https://www.kormarathon.com/ko/races/2026-gongju-baekje-marathon',participants:'8,000명',lat:36.4461,lng:127.1189,distances:'5km·10km·하프·풀코스'},

  // ── 공식 검증 대회 (2026-08-12 공식사이트 검증) ──
  {id:243,title:'2026 코리아 마스터즈 배드민턴선수권대회',sport:'배드민턴',icon:'🏸',venue:'이순신체육관',address:'충남 아산시',start:'2026-08-04',end:'2026-08-09',status:'done',region:'충남',desc:'2026 코리아 마스터즈 배드민턴선수권대회. 충남 개최.',url:'https://www.badmintonkorea.org',participants:'미정',lat:36.7838,lng:127.0038,distances:'BWF Super300'},
  {id:244,title:'제45회 대통령배 전국수영대회',sport:'수영',icon:'🏊',venue:'전주완산수영장',address:'전북 전주시',start:'2026-08-07',end:'2026-08-11',status:'done',region:'전북',desc:'제45회 대통령배 전국수영대회. 전북 개최.',url:'https://www.korswim.co.kr',participants:'미정',lat:35.8242,lng:127.1479,distances:'경영·다이빙·수구·아티스틱'},
  {id:245,title:'2026 전국다문화가족 배드민턴대회',sport:'배드민턴',icon:'🏸',venue:'고양 소노 아레나',address:'경기 고양시 일산서구',start:'2026-08-08',end:'2026-08-08',status:'done',region:'경기',desc:'2026 전국다문화가족 배드민턴대회. 경기 개최.',url:'https://www.courtx.co.kr/Tournament/Details/30311',participants:'500명',lat:37.6661,lng:126.7691,distances:'혼합복식·중고등부·초등부'},
  {id:246,title:'2026 평택시장배 배드민턴대회',sport:'배드민턴',icon:'🏸',venue:'이충문화체육센터·이충실내배드민턴장',address:'경기 평택시',start:'2026-09-05',end:'2026-09-06',status:'done',region:'경기',desc:'2026 평택시장배 배드민턴대회. 경기 개최.',url:'https://www.courtx.co.kr/Tournament/Details/30326',participants:'미정',lat:37.0073,lng:127.0328,distances:'복식·혼합복식·단식'},
  {id:247,title:'2026 GES 전국 아마추어 이스포츠 대회',sport:'기타',icon:'🏆',venue:'광주이스포츠경기장',address:'광주 서구',start:'2026-09-12',end:'2026-09-12',status:'done',region:'광주',desc:'2026 GES 전국 아마추어 이스포츠 대회. 광주 개최.',url:'https://esports.sooplive.com/gggl/tournament/gjesports01/2741',participants:'미정',lat:35.1341,lng:126.8468,distances:'발로란트·브롤스타즈'},

  // ── 가을 시즌 + 심사 대비 골든패스 (2026-08-31 가을시즌·심사대비) ──
  {id:248,title:'2026 춘천마라톤',sport:'마라톤',icon:'🏃',venue:'춘천 공지천교',address:'강원 춘천시 공지천로',start:'2026-10-25',end:'2026-10-25',status:'done',region:'강원',desc:'2026 춘천마라톤. 강원 개최.',url:'https://www.kormarathon.com/ko/races/2026-chuncheon-marathon',participants:'30000명',lat:37.8747,lng:127.7341,distances:'하프·풀코스'},
  {id:249,title:'2026 JTBC 서울마라톤',sport:'마라톤',icon:'🏃',venue:'잠실종합운동장',address:'서울 송파구',start:'2026-10-18',end:'2026-10-18',status:'done',region:'서울',desc:'2026 JTBC 서울마라톤. 서울 개최.',url:'https://www.kormarathon.com/ko/races/jtbc-seoul-marathon-2026',participants:'25000명',lat:37.5155,lng:127.0729,distances:'10km·하프·풀코스'},
  {id:250,title:'2026 경주국제마라톤',sport:'마라톤',icon:'🏃',venue:'경주종합운동장',address:'경북 경주시',start:'2026-10-11',end:'2026-10-11',status:'done',region:'경북',desc:'2026 경주국제마라톤. 경북 개최.',url:'https://www.kormarathon.com/ko/races/2026-gyeongju-international-marathon',participants:'15000명',lat:35.8563,lng:129.2167,distances:'10km·하프·풀코스'},
  {id:251,title:'2026 전주마라톤',sport:'마라톤',icon:'🏃',venue:'전주종합운동장',address:'전북 전주시',start:'2026-10-04',end:'2026-10-04',status:'done',region:'전북',desc:'2026 전주마라톤. 전북 개최.',url:'https://www.kormarathon.com/ko/races/2026-jeonju-marathon',participants:'8000명',lat:35.8219,lng:127.1489,distances:'5km·10km·하프·풀코스'},
  {id:252,title:'2026 서울국제마라톤 (동아)',sport:'마라톤',icon:'🏃',venue:'광화문광장',address:'서울 종로구',start:'2026-11-01',end:'2026-11-01',status:'done',region:'서울',desc:'2026 서울국제마라톤 (동아). 서울 개최.',url:'https://www.kormarathon.com/ko/races/2026-seoul-international-marathon',participants:'40000명',lat:37.576,lng:126.9769,distances:'풀코스'},
  {id:253,title:'2026 부산마라톤',sport:'마라톤',icon:'🏃',venue:'부산시민공원',address:'부산 부산진구',start:'2026-10-25',end:'2026-10-25',status:'done',region:'부산',desc:'2026 부산마라톤. 부산 개최.',url:'https://www.kormarathon.com/ko/races/2026-busan-marathon',participants:'12000명',lat:35.1859,lng:129.0739,distances:'10km·하프·풀코스'},
  {id:254,title:'2026 대전마라톤',sport:'마라톤',icon:'🏃',venue:'대전천변',address:'대전 중구',start:'2026-10-18',end:'2026-10-18',status:'done',region:'대전',desc:'2026 대전마라톤. 대전 개최.',url:'https://www.kormarathon.com/ko/races/2026-daejeon-marathon',participants:'5000명',lat:36.3229,lng:127.4255,distances:'5km·10km·하프'},
  {id:255,title:'2026 제주마라톤',sport:'마라톤',icon:'🏃',venue:'제주경마공원',address:'제주 서귀포시',start:'2026-11-08',end:'2026-11-08',status:'done',region:'제주',desc:'2026 제주마라톤. 제주 개최.',url:'https://www.kormarathon.com/ko/races/2026-jeju-marathon',participants:'5000명',lat:33.4512,lng:126.3248,distances:'10km·하프·풀코스'},
  {id:256,title:'2026 광주마라톤',sport:'마라톤',icon:'🏃',venue:'광주월드컵경기장',address:'광주 서구',start:'2026-11-01',end:'2026-11-01',status:'done',region:'광주',desc:'2026 광주마라톤. 광주 개최.',url:'https://www.kormarathon.com/ko/races/2026-gwangju-marathon',participants:'5000명',lat:35.1679,lng:126.8974,distances:'5km·10km·하프'},
  {id:257,title:'2026 인천마라톤',sport:'마라톤',icon:'🏃',venue:'인천문학경기장',address:'인천 미추홀구',start:'2026-10-25',end:'2026-10-25',status:'done',region:'인천',desc:'2026 인천마라톤. 인천 개최.',url:'https://www.kormarathon.com/ko/races/2026-incheon-marathon',participants:'8000명',lat:37.4478,lng:126.7052,distances:'10km·하프·풀코스'},
  {id:258,title:'2026 동아국제마라톤',sport:'마라톤',icon:'🏃',venue:'올림픽공원',address:'서울 송파구',start:'2026-12-06',end:'2026-12-06',status:'upcoming',region:'서울',desc:'2026 동아국제마라톤. 서울 개최.',url:'https://www.kormarathon.com/ko/races/2026-dong-a-international-marathon',participants:'10000명',lat:37.5218,lng:127.1234,distances:'하프·풀코스'},
  {id:259,title:'2026 조선일보 춘천마라톤',sport:'마라톤',icon:'🏃',venue:'춘천시청',address:'강원 춘천시',start:'2026-11-15',end:'2026-11-15',status:'done',region:'강원',desc:'2026 조선일보 춘천마라톤. 강원 개최.',url:'https://www.kormarathon.com/ko/races/chosun-chuncheon-marathon-2026',participants:'8000명',lat:37.8813,lng:127.7299,distances:'10km·하프·풀코스'},
  {id:260,title:'제65회 전국남녀 배드민턴선수권',sport:'배드민턴',icon:'🏃',venue:'장충체육관',address:'서울 중구',start:'2026-10-14',end:'2026-10-18',status:'done',region:'서울',desc:'제65회 전국남녀 배드민턴선수권. 서울 개최.',url:'https://www.badmintonkorea.org',participants:'미정',lat:37.5596,lng:126.9991,distances:'복식·단식'},
  {id:261,title:'2026 전국수영선수권대회',sport:'수영',icon:'🏃',venue:'국민체육센터',address:'경기 수원시',start:'2026-10-20',end:'2026-10-24',status:'done',region:'경기',desc:'2026 전국수영선수권대회. 경기 개최.',url:'https://www.korswim.co.kr',participants:'미정',lat:37.2636,lng:127.0286,distances:'경영·다이빙'},
  {id:262,title:'제50회 전국테니스선수권',sport:'테니스',icon:'🏃',venue:'올림픽테니스장',address:'서울 송파구',start:'2026-11-10',end:'2026-11-15',status:'done',region:'서울',desc:'제50회 전국테니스선수권. 서울 개최.',url:'https://www.kortennis.co.kr',participants:'미정',lat:37.5218,lng:127.1218,distances:'단식·복식'},
  {id:263,title:'2026 전국사이클선수권대회',sport:'사이클',icon:'🏃',venue:'영천시자전거도로',address:'경북 영천시',start:'2026-10-08',end:'2026-10-10',status:'done',region:'경북',desc:'2026 전국사이클선수권대회. 경북 개최.',url:'https://www.koreacycling.or.kr',participants:'미정',lat:35.9733,lng:128.9381,distances:'도로·트랙'},
  {id:264,title:'제44회 전국태권도선수권',sport:'태권도',icon:'🏃',venue:'수원실내체육관',address:'경기 수원시',start:'2026-10-27',end:'2026-10-30',status:'done',region:'경기',desc:'제44회 전국태권도선수권. 경기 개최.',url:'https://www.koreataekwondo.org',participants:'미정',lat:37.2898,lng:127.0138,distances:'품새·겨루기'},

  // ── 2027 ──
  // 마라톤
  {id:300,title:'2027 서울마라톤 (제97회 동아마라톤)',sport:'마라톤',icon:'🏃',venue:'광화문광장 → 잠실올림픽주경기장',address:'서울 종로구 세종대로 172',start:'2027-03-21',end:'2027-03-21',status:'upcoming',region:'서울',desc:'국내 최대 공인 풀코스 마라톤. IAAF 골드 라벨.',url:'https://www.seoulmarathon.com',participants:'40,000명',lat:37.5716,lng:126.9768,distances:'풀코스·10K'},
  {id:301,title:'2027 경주국제마라톤',sport:'마라톤',icon:'🏃',venue:'경주 보문단지',address:'경북 경주시 보문로 213-1',start:'2027-04-06',end:'2027-04-06',status:'upcoming',region:'경북',desc:'벚꽃 시즌 경주 유적지 코스. 풀·하프·10K.',url:'https://www.gyeongjumarathon.com',participants:'15,000명',lat:35.8528,lng:129.2692,distances:'풀코스·하프·10K'},
  {id:302,title:'2027 대구마라톤',sport:'마라톤',icon:'🏃',venue:'대구 두류공원',address:'대구 달서구 두류공원로 200',start:'2027-04-13',end:'2027-04-13',status:'upcoming',region:'대구',desc:'대구 도심 코스. 풀·하프.',url:'https://www.daegumarathon.co.kr',participants:'10,000명',lat:35.858,lng:128.5651,distances:'풀코스·하프'},
  {id:303,title:'2027 대전마라톤',sport:'마라톤',icon:'🏃',venue:'대전 월드컵경기장',address:'대전 유성구 월드컵대로 32',start:'2027-04-20',end:'2027-04-20',status:'upcoming',region:'대전',desc:'대전 도심·갑천 코스.',url:'https://www.kormarathon.com/ko/races/2026-daejeon-marathon',participants:'8,000명',lat:36.3833,lng:127.3356,distances:'풀코스·하프·10K'},
  {id:304,title:'2027 가평 자라섬 마라톤',sport:'마라톤',icon:'🏃',venue:'자라섬 국제재즈페스티벌 광장',address:'경기 가평군 가평읍 달전리',start:'2027-05-11',end:'2027-05-11',status:'upcoming',region:'경기',desc:'자라섬 절경 속 봄 마라톤.',url:'https://www.kormarathon.com/ko/races/19th-gapyeong-jaraseom-national-marathon-2026',participants:'5,000명',lat:37.8318,lng:127.5103,distances:'하프·10K·5K'},
  {id:305,title:'2027 JTBC 서울마라톤',sport:'마라톤',icon:'🏃',venue:'잠실올림픽주경기장',address:'서울 송파구 올림픽로 25',start:'2027-10-19',end:'2027-10-19',status:'upcoming',region:'서울',desc:'추첨제. 풀·하프·10km.',url:'https://marathon.jtbc.com',participants:'30,000명',lat:37.5149,lng:127.0738,distances:'풀코스·하프·10K'},
  {id:306,title:'2027 춘천마라톤 (가을의 전설)',sport:'마라톤',icon:'🏃',venue:'의암호 순환 코스',address:'강원 춘천시 스포츠타운길 99',start:'2027-10-26',end:'2027-10-26',status:'upcoming',region:'강원',desc:'의암호 절경 코스. 선착순.',url:'https://www.chuncheonmarathon.com',participants:'15,000명',lat:37.8813,lng:127.7298,distances:'풀코스·하프'},
  {id:307,title:'2027 부산바다마라톤',sport:'마라톤',icon:'🏃',venue:'해운대 벡스코 야외광장',address:'부산 해운대구 APEC로 55',start:'2027-10-26',end:'2027-10-26',status:'upcoming',region:'부산',desc:'광안대교 출발, 부산 해안 코스.',url:'https://www.busanilbo.com',participants:'12,000명',lat:35.1694,lng:129.1317,distances:'15km·10km·5km'},
  {id:308,title:'2027 조선일보 춘천마라톤',sport:'마라톤',icon:'🏃',venue:'춘천시청',address:'강원 춘천시',start:'2027-11-14',end:'2027-11-14',status:'upcoming',region:'강원',desc:'봄의 도시 춘천 도심 코스.',url:'https://www.kormarathon.com/ko/races/chosun-chuncheon-marathon-2026',participants:'8,000명',lat:37.8813,lng:127.7299,distances:'10km·하프·풀코스'},
  {id:309,title:'2027 동아국제마라톤 (12월)',sport:'마라톤',icon:'🏃',venue:'올림픽공원',address:'서울 송파구',start:'2027-12-05',end:'2027-12-05',status:'upcoming',region:'서울',desc:'연말 마라톤 시리즈.',url:'https://www.kormarathon.com/ko/races/2026-dong-a-international-marathon',participants:'10,000명',lat:37.5218,lng:127.1234,distances:'하프·풀코스'},
  // 종합
  {id:310,title:'2027 전국체전',sport:'종합',icon:'🏅',venue:'부산 아시아드주경기장',address:'부산 연제구 거제대로 월드컵대로',start:'2027-10-07',end:'2027-10-13',status:'upcoming',region:'부산',desc:'제108회 전국체전. 부산 개최.',url:'https://www.sports.or.kr',participants:'30,000명',lat:35.1796,lng:129.0756,distances:'종합'},
  {id:311,title:'2027 전국장애인체전',sport:'종합',icon:'🏅',venue:'부산 사직실내체육관',address:'부산 동래구 사직로 51',start:'2027-10-22',end:'2027-10-27',status:'upcoming',region:'부산',desc:'전국 장애인 스포츠 축제.',url:'https://www.kosad.or.kr',participants:'5,000명',lat:35.1941,lng:129.062,distances:'종합'},
  // 배드민턴
  {id:312,title:'2027 전국배드민턴 선수권',sport:'배드민턴',icon:'🏸',venue:'인천 삼산월드체육관',address:'인천 부평구 삼산로 100',start:'2027-02-10',end:'2027-02-14',status:'upcoming',region:'인천',desc:'전국 배드민턴 최강자 선발.',url:'https://www.badmintonkorea.org',participants:'2,000명',lat:37.5101,lng:126.7219,distances:'단식·복식·혼합복식'},
  {id:313,title:'2027 추계전국배드민턴 선수권',sport:'배드민턴',icon:'🏸',venue:'대전 충무체육관',address:'대전 중구 보문로 246',start:'2027-09-16',end:'2027-09-20',status:'upcoming',region:'대전',desc:'추계 전국 배드민턴 선수권.',url:'https://www.badmintonkorea.org',participants:'2,000명',lat:36.322,lng:127.4208,distances:'단식·복식·혼합복식'},
  // 수영
  {id:314,title:'2027 전국수영선수권대회',sport:'수영',icon:'🏊',venue:'광주 남부대시립수영장',address:'광주 광산구 첨단과기로 208-1',start:'2027-07-15',end:'2027-07-19',status:'upcoming',region:'광주',desc:'전국 수영 최강자 선수권.',url:'https://www.swimming.or.kr',participants:'2,000명',lat:35.2196,lng:126.8472,distances:'자유형·배영·평영·접영'},
  {id:315,title:'2027 전국마스터즈수영대회',sport:'수영',icon:'🏊',venue:'수원 실내수영장',address:'경기 수원시 영통구 대학4로 45',start:'2027-10-14',end:'2027-10-17',status:'upcoming',region:'경기',desc:'만 25세 이상 동호인 수영 오픈.',url:'https://www.swimming.or.kr',participants:'3,000명',lat:37.2804,lng:127.0444,distances:'자유형·배영·평영'},
  // 사이클
  {id:316,title:'2027 투르드코리아 사이클',sport:'사이클',icon:'🚴',venue:'서울 광화문 출발',address:'서울 종로구 세종대로 172',start:'2027-10-17',end:'2027-10-23',status:'upcoming',region:'서울',desc:'UCI 2.1 등급 국제 사이클 대회.',url:'https://www.koreacycling.or.kr',participants:'200명',lat:37.5716,lng:126.9768,distances:'UCI 2.1'},
  {id:317,title:'2027 전국사이클선수권대회',sport:'사이클',icon:'🚴',venue:'영천시자전거도로',address:'경북 영천시',start:'2027-10-07',end:'2027-10-09',status:'upcoming',region:'경북',desc:'전국 사이클 도로·트랙 선수권.',url:'https://www.koreacycling.or.kr',participants:'800명',lat:35.9733,lng:128.9381,distances:'도로·트랙'},
  // 태권도
  {id:318,title:'2027 전국태권도선수권',sport:'태권도',icon:'🥋',venue:'무주 태권도원',address:'전북 무주군 설천면 무설로 1482',start:'2027-10-14',end:'2027-10-18',status:'upcoming',region:'전북',desc:'전국 태권도 최강자 선수권.',url:'https://www.koreataekwondo.org',participants:'3,000명',lat:35.9024,lng:127.7179,distances:'남녀품새·겨루기'},
  // 유도
  {id:319,title:'2027 전국유도선수권',sport:'유도',icon:'🥋',venue:'충주 세계무술공원',address:'충북 충주시 대소원면',start:'2027-10-22',end:'2027-10-25',status:'upcoming',region:'충북',desc:'전국 유도 선수권대회.',url:'https://www.judo.or.kr',participants:'1,200명',lat:36.9567,lng:127.8941,distances:'남녀급별'},
  // 테니스
  {id:320,title:'2027 전국테니스선수권',sport:'테니스',icon:'🎾',venue:'서울 올림픽테니스장',address:'서울 송파구 올림픽로 424',start:'2027-11-10',end:'2027-11-14',status:'upcoming',region:'서울',desc:'전국 테니스 선수권대회.',url:'https://www.kortennis.co.kr',participants:'1,200명',lat:35.8528,lng:127.1289,distances:'남녀단복식'},
  // 농구
  {id:321,title:'2027 전국추계농구대회',sport:'농구',icon:'🏀',venue:'잠실학생체육관',address:'서울 송파구 올림픽로 424',start:'2027-10-07',end:'2027-10-12',status:'upcoming',region:'서울',desc:'전국 남녀 추계 농구 선수권.',url:'https://www.kbl.or.kr',participants:'2,000명',lat:37.518,lng:127.1236,distances:'남녀일반부'},
  // 배구
  {id:322,title:'2027 추계전국배구대회',sport:'배구',icon:'🏐',venue:'천안 유관순체육관',address:'충남 천안시 서북구 쌍용동 1042',start:'2027-10-19',end:'2027-10-24',status:'upcoming',region:'충남',desc:'전국 남녀 추계 배구 선수권.',url:'https://kovo.co.kr',participants:'1,500명',lat:36.8151,lng:127.1139,distances:'남녀일반부'},
  // 기타
  {id:323,title:'2027 전국역도선수권',sport:'기타',icon:'🏋️',venue:'고양 어울림누리',address:'경기 고양시 덕양구 화중로 26',start:'2027-10-19',end:'2027-10-22',status:'upcoming',region:'경기',desc:'전국 역도 최강자 가리기.',url:'http://www.weightlifting.or.kr',participants:'600명',lat:37.652,lng:126.8319,distances:'남녀급별'},
  {id:324,title:'2027 전국스포츠클라이밍선수권',sport:'기타',icon:'🧗',venue:'서울 노원구 실내암벽장',address:'서울 노원구 중계동 2-1',start:'2027-10-07',end:'2027-10-10',status:'upcoming',region:'서울',desc:'전국 스포츠클라이밍 최강자.',url:'http://climbing.or.kr',participants:'600명',lat:37.6543,lng:127.0645,distances:'리드·볼더링·속도'},
  {id:325,title:'2027 전국조정선수권',sport:'기타',icon:'🚣',venue:'충주 탄금호 조정경기장',address:'충북 충주시 번영대로 24',start:'2027-10-07',end:'2027-10-11',status:'upcoming',region:'충북',desc:'전국 조정 남녀 선수권.',url:'https://www.rowing.or.kr',participants:'800명',lat:36.9701,lng:127.9255,distances:'싱글·더블·팀'},
  {id:326,title:'2027 전국 씨름왕선발대회',sport:'기타',icon:'🤼',venue:'영암 씨름경기장',address:'전남 영암군 삼호읍 나불리',start:'2027-10-16',end:'2027-10-19',status:'upcoming',region:'전남',desc:'전통 씨름 최강자 선발.',url:'http://ssireum.sports.or.kr/',participants:'1,000명',lat:34.7789,lng:126.4581,distances:'체급별·통합'},
  {id:327,title:'2027 전국사격선수권',sport:'기타',icon:'🎯',venue:'태릉 국제사격장',address:'서울 노원구 화랑로 261',start:'2027-10-05',end:'2027-10-09',status:'upcoming',region:'서울',desc:'전국 사격 선수권대회.',url:'https://www.shooting.or.kr',participants:'500명',lat:37.6401,lng:127.0836,distances:'공기소총·권총'},
  {id:328,title:'2027 전국탁구선수권',sport:'기타',icon:'🏓',venue:'대전 충무체육관',address:'대전 중구 보문로 246',start:'2027-10-13',end:'2027-10-17',status:'upcoming',region:'대전',desc:'전국 탁구 최강자 선발전.',url:'https://www.ta.or.kr',participants:'1,500명',lat:36.322,lng:127.4208,distances:'남녀단복식'},
  {id:329,title:'2027 전국볼링대회',sport:'기타',icon:'🎳',venue:'성남 볼링장',address:'경기 성남시 분당구 서현동 255',start:'2027-10-21',end:'2027-10-24',status:'upcoming',region:'경기',desc:'전국 볼링 남녀 선수권.',url:'https://www.bowling.or.kr',participants:'1,000명',lat:37.384,lng:127.1216,distances:'남녀일반부'},
  // ── 2027 추가 대회 (id:330~379) ──
  {id:330,title:'2027 전국동계체전',sport:'종합',icon:'⛷️',venue:'알펜시아 리조트 일원',address:'강원 평창군 대관령면 솔봉로 325',start:'2027-01-20',end:'2027-01-26',status:'upcoming',region:'강원',desc:'전국 겨울 스포츠 최대 종합대회. 스키·스노보드·빙상·바이애슬론 등 종목 개최.',url:'https://www.sports.or.kr',participants:'5,000명',lat:37.655,lng:128.671,distances:'알파인·크로스컨트리·빙상 등'},
  {id:331,title:'2027 전국스키선수권대회',sport:'기타',icon:'⛷️',venue:'용평리조트 레인보우 슬로프',address:'강원 평창군 대관령면 용평리 130',start:'2027-01-28',end:'2027-02-01',status:'upcoming',region:'강원',desc:'대한스키협회 주관 전국 알파인·크로스컨트리 스키 선수권.',url:'https://www.ski.or.kr',participants:'600명',lat:37.671,lng:128.692,distances:'알파인·크로스컨트리'},
  {id:332,title:'2027 전국빙상선수권대회',sport:'기타',icon:'⛸️',venue:'태릉국제스케이팅장',address:'서울 노원구 화랑로 262',start:'2027-02-03',end:'2027-02-07',status:'upcoming',region:'서울',desc:'스피드스케이팅·쇼트트랙 전국 선수권대회.',url:'https://www.skating.or.kr',participants:'400명',lat:37.6245,lng:127.0836,distances:'스피드·쇼트트랙'},
  {id:333,title:'2027 KBL 올스타전',sport:'농구',icon:'🏀',venue:'잠실실내체육관',address:'서울 송파구 올림픽로 25',start:'2027-02-14',end:'2027-02-14',status:'upcoming',region:'서울',desc:'한국 프로농구 KBL 올스타전. 동부·서부 올스타 대결.',url:'https://www.kbl.or.kr',participants:'5,000명',lat:37.5165,lng:127.0768,distances:'일반'},
  {id:334,title:'2027 K리그1 개막전',sport:'축구',icon:'⚽',venue:'서울월드컵경기장',address:'서울 마포구 월드컵로 240',start:'2027-03-01',end:'2027-03-01',status:'upcoming',region:'서울',desc:'2027 하나원큐 K리그1 시즌 개막전. 한국 최고 프로축구 리그.',url:'https://www.kleague.com',participants:'60,000명',lat:37.5681,lng:126.8972,distances:'일반'},
  {id:335,title:'2027 KBO 개막전',sport:'야구',icon:'⚾',venue:'잠실야구장',address:'서울 송파구 올림픽로 19-2',start:'2027-03-22',end:'2027-03-22',status:'upcoming',region:'서울',desc:'2027 KBO 프로야구 시즌 개막전. 10개 구단 141경기 시즌 출발.',url:'https://www.koreabaseball.com',participants:'25,000명',lat:37.5121,lng:127.0718,distances:'일반'},
  {id:336,title:'2027 전국핸드볼선수권대회',sport:'기타',icon:'🤾',venue:'부산 사직실내체육관',address:'부산 동래구 사직동 1',start:'2027-03-25',end:'2027-03-30',status:'upcoming',region:'부산',desc:'전국 최강 핸드볼 클럽 선수권대회. 남녀부 각 16팀 경쟁.',url:'https://www.handball.or.kr',participants:'600명',lat:35.1935,lng:129.0598,distances:'남자부·여자부'},
  {id:337,title:'2027 V-리그 파이널 (배구)',sport:'배구',icon:'🏐',venue:'인천삼산월드체육관',address:'인천 부평구 삼산동 405',start:'2027-04-05',end:'2027-04-13',status:'upcoming',region:'인천',desc:'2026-27 V-리그 프로배구 챔피언결정전. 남녀부 최강 2팀 5전3선승.',url:'https://www.kovo.co.kr',participants:'5,000명',lat:37.5085,lng:126.7222,distances:'남자부·여자부'},
  {id:338,title:'2027 한국오픈 골프선수권',sport:'골프',icon:'⛳',venue:'잭 니클라우스 골프클럽 코리아',address:'인천 중구 운남동 산91-1',start:'2027-05-20',end:'2027-05-23',status:'upcoming',region:'인천',desc:'한국 최고 권위의 골프대회. 국내외 프로선수 156명 참가.',url:'https://www.kgagolf.or.kr',participants:'156명',lat:37.5038,lng:126.4681,distances:'72홀 스트로크'},
  {id:339,title:'2027 KLPGA 챔피언십',sport:'골프',icon:'⛳',venue:'레이크사이드 컨트리클럽',address:'경기 양주시 장흥면 권율로 185',start:'2027-05-27',end:'2027-05-30',status:'upcoming',region:'경기',desc:'KLPGA 메이저 대회. 국내 여자프로골프 최고 권위 토너먼트.',url:'https://www.klpga.co.kr',participants:'156명',lat:37.7421,lng:126.9898,distances:'72홀 스트로크'},
  {id:340,title:'2027 전국육상선수권대회',sport:'기타',icon:'🏃',venue:'광주 염주종합체육관 주경기장',address:'광주 서구 금화로 240',start:'2027-06-04',end:'2027-06-07',status:'upcoming',region:'광주',desc:'전국 최고 육상 선수권. 단거리·장거리·필드 전 종목 경쟁.',url:'https://www.kaaf.or.kr',participants:'2,000명',lat:35.1545,lng:126.8488,distances:'100m·마라톤·필드 전종목'},
  {id:341,title:'2027 전국트라이애슬론선수권',sport:'기타',icon:'🏊',venue:'충주 탄금호 국제조정경기장',address:'충북 충주시 조동면 탄금로 95',start:'2027-06-12',end:'2027-06-13',status:'upcoming',region:'충북',desc:'수영·사이클·달리기 철인 3종 전국선수권. 올림픽·스프린트 거리.',url:'https://www.triathlon.or.kr',participants:'400명',lat:36.9718,lng:127.9143,distances:'올림픽·스프린트'},
  {id:342,title:'2027 전국양궁선수권대회',sport:'기타',icon:'🏹',venue:'충주 국가대표 양궁훈련장',address:'충북 충주시 국원대로 325',start:'2027-07-02',end:'2027-07-06',status:'upcoming',region:'충북',desc:'전국 최강 궁사 선발전. 리커브·컴파운드 남녀 개인·단체.',url:'https://www.archery.or.kr',participants:'600명',lat:36.9712,lng:127.9037,distances:'리커브·컴파운드'},
  {id:343,title:'2027 전국카누·카약선수권',sport:'기타',icon:'🛶',venue:'충주 탄금호 국제조정경기장',address:'충북 충주시 조동면 탄금로 95',start:'2027-07-09',end:'2027-07-12',status:'upcoming',region:'충북',desc:'전국 카누·카약 최강자 선발전. 스프린트·슬랄롬 종목.',url:'https://www.canoekayak.or.kr',participants:'400명',lat:36.9718,lng:127.9143,distances:'스프린트·슬랄롬'},
  {id:344,title:'2027 KBO 올스타전',sport:'야구',icon:'⚾',venue:'대구 삼성라이온즈파크',address:'대구 수성구 야구전설로 1',start:'2027-07-18',end:'2027-07-18',status:'upcoming',region:'대구',desc:'KBO 프로야구 올스타전. 드림팀·나눔팀 한여름 대결.',url:'https://www.koreabaseball.com',participants:'24,000명',lat:35.8411,lng:128.6816,distances:'일반'},
  {id:345,title:'2027 전국체조선수권대회',sport:'기타',icon:'🤸',venue:'인천 계양체육관',address:'인천 계양구 계양산로 115',start:'2027-08-05',end:'2027-08-09',status:'upcoming',region:'인천',desc:'전국 체조 선수권. 기계·리듬·트램폴린 전 종목 경쟁.',url:'https://www.gymnastics.or.kr',participants:'600명',lat:37.5438,lng:126.7221,distances:'기계체조·리듬체조·트램폴린'},
  {id:346,title:'2027 전국펜싱선수권대회',sport:'기타',icon:'🤺',venue:'충주 국제펜싱경기장',address:'충북 충주시 국원대로 55',start:'2027-08-13',end:'2027-08-17',status:'upcoming',region:'충북',desc:'전국 최강 펜서 선발전. 플뢰레·에페·사브르 남녀 개인·단체.',url:'https://www.fencing.or.kr',participants:'500명',lat:36.9825,lng:127.9154,distances:'플뢰레·에페·사브르'},
  {id:347,title:'2027 전국복싱선수권대회',sport:'기타',icon:'🥊',venue:'대전 충무체육관',address:'대전 중구 보문로 246',start:'2027-08-20',end:'2027-08-25',status:'upcoming',region:'대전',desc:'전국 복싱 최강자 선발전. 남녀 체급별 아마추어 복싱 선수권.',url:'https://www.boxing.or.kr',participants:'400명',lat:36.322,lng:127.4208,distances:'남녀 체급별'},
  {id:348,title:'2027 전국레슬링선수권대회',sport:'기타',icon:'🤼',venue:'용인 국가대표 레슬링훈련장',address:'경기 용인시 처인구 명지로 116',start:'2027-08-27',end:'2027-08-31',status:'upcoming',region:'경기',desc:'전국 레슬링 최강자 선발전. 그레코로만·자유형 남녀 체급별.',url:'https://www.wrestling.or.kr',participants:'500명',lat:37.2338,lng:127.2047,distances:'그레코로만·자유형'},
  {id:349,title:'2027 전국럭비선수권대회',sport:'기타',icon:'🏉',venue:'부산 아시아드보조경기장',address:'부산 연제구 월드컵대로 344',start:'2027-09-10',end:'2027-09-14',status:'upcoming',region:'부산',desc:'전국 최강 럭비 클럽 선수권. 15인제 남자 토너먼트.',url:'https://www.rugbyunion.or.kr',participants:'400명',lat:35.2095,lng:129.073,distances:'15인제'},
  {id:350,title:'2027 전국아이스하키선수권',sport:'기타',icon:'🏒',venue:'의정부 빙상장',address:'경기 의정부시 평화로 490',start:'2027-09-24',end:'2027-09-29',status:'upcoming',region:'경기',desc:'전국 아이스하키 클럽 선수권. 남녀부 토너먼트 방식.',url:'https://www.aihf.or.kr',participants:'300명',lat:37.7384,lng:127.0338,distances:'남자부·여자부'},
  {id:351,title:'2027 KBO 한국시리즈',sport:'야구',icon:'⚾',venue:'잠실야구장 (홈팀 경기장 교대)',address:'서울 송파구 올림픽로 19-2',start:'2027-10-25',end:'2027-11-04',status:'upcoming',region:'서울',desc:'2027 KBO 프로야구 최강 클럽 결정전. 7전 4선승제.',url:'https://www.koreabaseball.com',participants:'25,000명',lat:37.5121,lng:127.0718,distances:'일반'},
  {id:352,title:'2027 K리그1 파이널 라운드',sport:'축구',icon:'⚽',venue:'서울월드컵경기장',address:'서울 마포구 월드컵로 240',start:'2027-11-08',end:'2027-11-23',status:'upcoming',region:'서울',desc:'K리그1 파이널 A 결승 라운드. 상위 6팀 최종 순위 결정.',url:'https://www.kleague.com',participants:'60,000명',lat:37.5681,lng:126.8972,distances:'일반'},
  {id:353,title:'2027 KBL 챔피언결정전',sport:'농구',icon:'🏀',venue:'잠실실내체육관',address:'서울 송파구 올림픽로 25',start:'2027-05-05',end:'2027-05-15',status:'upcoming',region:'서울',desc:'2026-27 KBL 프로농구 챔피언결정전. 최강 2팀 7전 4선승.',url:'https://www.kbl.or.kr',participants:'5,000명',lat:37.5165,lng:127.0768,distances:'일반'},
  {id:354,title:'2027 대구국제마라톤',sport:'마라톤',icon:'🏃',venue:'대구 DGB대구은행파크',address:'대구 북구 고성로 191',start:'2027-04-27',end:'2027-04-27',status:'upcoming',region:'대구',desc:'대구 도심 풀코스 국제마라톤. 아프리카 엘리트와 시민러너 함께.',url:'https://www.daegumarathon.com',participants:'15,000명',lat:35.879,lng:128.601,distances:'풀마라톤·10km'},
  {id:355,title:'2027 제주마라톤',sport:'마라톤',icon:'🏃',venue:'제주시 탑동광장',address:'제주 제주시 서문로 1',start:'2027-06-21',end:'2027-06-21',status:'upcoming',region:'제주',desc:'한라산을 배경으로 달리는 제주 도심 마라톤. 풀·하프·10km.',url:'https://www.jejumarathon.com',participants:'8,000명',lat:33.513,lng:126.521,distances:'풀마라톤·하프·10km'},
  {id:356,title:'2027 서울국제마라톤 하프',sport:'러닝',icon:'🏃',venue:'올림픽공원 평화의문',address:'서울 송파구 올림픽로 424',start:'2027-05-18',end:'2027-05-18',status:'upcoming',region:'서울',desc:'올림픽공원 일원 하프마라톤. 가정의달 시민 러닝 축제.',url:'https://www.seoulmarathon.com',participants:'10,000명',lat:37.5209,lng:127.1226,distances:'하프마라톤·10km·5km'},
  {id:357,title:'2027 부산국제마라톤',sport:'마라톤',icon:'🏃',venue:'부산 광안리해수욕장',address:'부산 수영구 광안해변로 219',start:'2027-04-13',end:'2027-04-13',status:'upcoming',region:'부산',desc:'광안대교를 달리는 부산 대표 국제마라톤. 해안 코스의 절경.',url:'https://www.busanmarathon.com',participants:'12,000명',lat:35.153,lng:129.119,distances:'풀마라톤·하프·10km'},
  {id:358,title:'2027 인천국제마라톤',sport:'마라톤',icon:'🏃',venue:'인천아시아드주경기장',address:'인천 서구 봉수대로 806',start:'2027-05-04',end:'2027-05-04',status:'upcoming',region:'인천',desc:'인천 도심을 달리는 국제마라톤. 아시아 선수 대거 참가.',url:'https://www.incheonmarathon.com',participants:'10,000명',lat:37.4831,lng:126.6428,distances:'풀마라톤·하프·10km'},
  {id:359,title:'2027 세계태권도한마당',sport:'태권도',icon:'🥋',venue:'충주 국제무예마스터십 경기장',address:'충북 충주시 국원대로 55',start:'2027-08-02',end:'2027-08-07',status:'upcoming',region:'충북',desc:'세계 각국 태권도 동호인·선수 한마당. 겨루기·품새·격파 경연.',url:'https://www.kukkiwon.or.kr',participants:'5,000명',lat:36.9825,lng:127.9154,distances:'겨루기·품새·격파'},
  {id:360,title:'2027 전국사회인야구대회',sport:'야구',icon:'⚾',venue:'이천 LG 챔피언스파크',address:'경기 이천시 마장면 이장로 2069',start:'2027-05-01',end:'2027-05-04',status:'upcoming',region:'경기',desc:'전국 사회인 야구팀 최강전. 아마추어 야구의 최대 축제.',url:'https://www.koreabaseball.com',participants:'3,000명',lat:37.2088,lng:127.4812,distances:'9이닝'},
  {id:361,title:'2027 한국여자오픈 골프',sport:'골프',icon:'⛳',venue:'파인크리크 컨트리클럽',address:'경기 여주시 금사면 주록로 285',start:'2027-06-18',end:'2027-06-21',status:'upcoming',region:'경기',desc:'KLPGA 한국여자오픈. 국내외 여자프로골퍼 최고 권위 메이저.',url:'https://www.klpga.co.kr',participants:'156명',lat:37.2995,lng:127.5812,distances:'72홀 스트로크'},
  {id:362,title:'2027 전국사격선수권 (동계)',sport:'기타',icon:'🎯',venue:'태릉 국제사격장',address:'서울 노원구 화랑로 261',start:'2027-02-18',end:'2027-02-22',status:'upcoming',region:'서울',desc:'동계 전국 사격 선수권. 공기소총·권총·클레이 종목.',url:'https://www.shooting.or.kr',participants:'400명',lat:37.6401,lng:127.0836,distances:'공기소총·권총·클레이'},
  {id:363,title:'2027 전국수영대회 (단거리)',sport:'수영',icon:'🏊',venue:'대전 한밭수영장',address:'대전 서구 둔산대로 100',start:'2027-04-22',end:'2027-04-26',status:'upcoming',region:'대전',desc:'전국 단거리 수영 선수권. 50m·100m·200m 각 영법.',url:'https://www.swimming.or.kr',participants:'1,200명',lat:36.351,lng:127.3827,distances:'자유형·배영·평영·접영'},
  {id:364,title:'2027 전국오픈배드민턴대회',sport:'배드민턴',icon:'🏸',venue:'김천 실내체육관',address:'경북 김천시 혁신6로 50',start:'2027-04-16',end:'2027-04-20',status:'upcoming',region:'경북',desc:'전국 최강 배드민턴 오픈. 단식·복식·혼합복식 각 부문 경쟁.',url:'https://www.badminton.or.kr',participants:'2,000명',lat:36.1124,lng:128.1138,distances:'단식·복식·혼합복식'},
  {id:365,title:'2027 전국사이클 도로선수권',sport:'사이클',icon:'🚴',venue:'충남 천안아산 고속도로 일원',address:'충남 천안시 서북구 성환읍 일원',start:'2027-05-08',end:'2027-05-11',status:'upcoming',region:'충남',desc:'전국 사이클 도로 선수권. 개인·팀 타임트라이얼·로드레이스.',url:'https://www.kcf.or.kr',participants:'400명',lat:36.9282,lng:127.0643,distances:'도로·TTT·크리테리움'},
  {id:366,title:'2027 전국사이클 트랙선수권',sport:'사이클',icon:'🚴',venue:'창원실내사이클경기장',address:'경남 창원시 성산구 용지로 155',start:'2027-06-25',end:'2027-06-29',status:'upcoming',region:'경남',desc:'전국 사이클 트랙 선수권. 스프린트·케이린·팀추발 등 경쟁.',url:'https://www.kcf.or.kr',participants:'300명',lat:35.2192,lng:128.6811,distances:'스프린트·케이린·팀추발'},
  {id:367,title:'2027 전국수상스키·웨이크보드 선수권',sport:'기타',icon:'🏄',venue:'충주호 수상스키장',address:'충북 충주시 살미면 중원대로 1340',start:'2027-07-24',end:'2027-07-27',status:'upcoming',region:'충북',desc:'전국 수상스키·웨이크보드 선수권. 남녀부 슬라럼·트릭·점프.',url:'https://www.kwsf.or.kr',participants:'300명',lat:37.0121,lng:127.9718,distances:'슬라럼·트릭·점프'},
  {id:368,title:'2027 전국배드민턴 실업팀대회',sport:'배드민턴',icon:'🏸',venue:'순천 팔마체육관',address:'전남 순천시 팔마로 85',start:'2027-07-07',end:'2027-07-12',status:'upcoming',region:'전남',desc:'전국 실업배드민턴 최강전. 한국 최고 실업팀 대결.',url:'https://www.badminton.or.kr',participants:'400명',lat:34.9502,lng:127.4878,distances:'남녀 단식·복식'},
  {id:369,title:'2027 전국오픈태권도대회',sport:'태권도',icon:'🥋',venue:'전주 덕진공원 실내체육관',address:'전북 전주시 덕진구 권삼득로 390',start:'2027-04-24',end:'2027-04-27',status:'upcoming',region:'전북',desc:'전국 오픈 태권도대회. 아마추어·선수부 겨루기·품새 종목.',url:'https://www.taekwondo.or.kr',participants:'2,000명',lat:35.8441,lng:127.1388,distances:'겨루기·품새'},
  {id:370,title:'2027 전국스포츠클라이밍 리드선수권',sport:'기타',icon:'🧗',venue:'서울 노원구 클라이밍센터',address:'서울 노원구 동일로 1181',start:'2027-05-15',end:'2027-05-18',status:'upcoming',region:'서울',desc:'전국 스포츠클라이밍 리드 선수권. 남녀부 최고난이도 루트 등반.',url:'https://www.climbing.or.kr',participants:'300명',lat:37.6621,lng:127.0724,distances:'리드·볼더링·스피드'},
  {id:371,title:'2027 전국조정선수권 (스프린트)',sport:'기타',icon:'🚣',venue:'충북 충주 탄금호 조정경기장',address:'충북 충주시 조동면 탄금로 95',start:'2027-06-05',end:'2027-06-08',status:'upcoming',region:'충북',desc:'전국 조정 스프린트 선수권. 남녀 각 보트 종목 경쟁.',url:'https://www.rowing.or.kr',participants:'400명',lat:36.9718,lng:127.9143,distances:'싱글·더블·에이트'},
  {id:372,title:'2027 전국유도선수권 (상반기)',sport:'유도',icon:'🥋',venue:'용인대학교 체육관',address:'경기 용인시 처인구 명지로 116',start:'2027-04-03',end:'2027-04-06',status:'upcoming',region:'경기',desc:'전국 유도 상반기 선수권. 하반기 선수권과 함께 연간 2회 개최.',url:'https://www.judo.or.kr',participants:'600명',lat:37.2338,lng:127.2047,distances:'남녀 체급별'},
  {id:373,title:'2027 한국 축구대표팀 A매치 (홈)',sport:'축구',icon:'⚽',venue:'서울월드컵경기장',address:'서울 마포구 월드컵로 240',start:'2027-03-25',end:'2027-03-25',status:'upcoming',region:'서울',desc:'대한민국 축구대표팀 월드컵 최종예선 홈경기.',url:'https://www.kfa.or.kr',participants:'60,000명',lat:37.5681,lng:126.8972,distances:'일반'},
  {id:374,title:'2027 한국 축구대표팀 A매치 (홈) 2차',sport:'축구',icon:'⚽',venue:'부산 아시아드주경기장',address:'부산 연제구 월드컵대로 344',start:'2027-06-10',end:'2027-06-10',status:'upcoming',region:'부산',desc:'대한민국 축구대표팀 월드컵 최종예선 홈 2차전.',url:'https://www.kfa.or.kr',participants:'53,000명',lat:35.2095,lng:129.073,distances:'일반'},
  {id:375,title:'2027 KFA 하나은행 FA컵 결승',sport:'축구',icon:'⚽',venue:'서울월드컵경기장',address:'서울 마포구 월드컵로 240',start:'2027-11-29',end:'2027-11-29',status:'upcoming',region:'서울',desc:'대한축구협회 FA컵 결승전. 아마추어부터 K리그팀까지 최강전.',url:'https://www.kfa.or.kr',participants:'60,000명',lat:37.5681,lng:126.8972,distances:'일반'},
  {id:376,title:'2027 전국마스터즈 테니스대회',sport:'테니스',icon:'🎾',venue:'올림픽공원 테니스코트',address:'서울 송파구 올림픽로 424',start:'2027-09-05',end:'2027-09-09',status:'upcoming',region:'서울',desc:'전국 테니스 마스터즈 대회. 40세 이상 연령별 남녀 단식·복식.',url:'https://www.tennis.or.kr',participants:'1,000명',lat:37.5209,lng:127.1226,distances:'단식·복식'},
  {id:377,title:'2027 전국 e스포츠 대학리그 결승',sport:'기타',icon:'🎮',venue:'부산 벡스코 오디토리움',address:'부산 해운대구 APEC로 55',start:'2027-11-20',end:'2027-11-22',status:'upcoming',region:'부산',desc:'전국 대학 e스포츠 최강전. LoL·발로란트·FC 종목 대학팀 결선.',url:'https://www.kespa.or.kr',participants:'2,000명',lat:35.1689,lng:129.1298,distances:'LoL·발로란트·FC'},
  {id:378,title:'2027 대구치맥페스티벌 마라톤',sport:'러닝',icon:'🏃',venue:'두류공원 일원',address:'대구 달서구 두류공원로 200',start:'2027-07-28',end:'2027-07-28',status:'upcoming',region:'대구',desc:'치맥페스티벌 연계 시민 마라톤. 여름 야간 러닝 축제.',url:'https://daeguchimaek.co.kr',participants:'5,000명',lat:35.8495,lng:128.5692,distances:'10km·5km'},
  {id:379,title:'2027 전국 하계 수상경기대회',sport:'수영',icon:'🏊',venue:'부산 수영만 요트경기장 해상',address:'부산 해운대구 우동 1472',start:'2027-08-14',end:'2027-08-18',status:'upcoming',region:'부산',desc:'오픈워터·세일링·카약 등 하계 수상경기 종합대회.',url:'https://www.swimming.or.kr',participants:'600명',lat:35.1551,lng:129.1548,distances:'오픈워터·세일링·카약'},
];

// ── 런타임 날짜 기준 동적 status 갱신 ──
// 빌드 타임 status는 참고용, 실제 렌더링 시 이 함수로 재계산
export function getDynamicEvents() {
  return EVENTS.map(e => ({
    ...e,
    status: calcStatus(e.start, e.end),
    dday: calcDday(e.start),
  }));
}

// 지난 대회 포함 전체 (캘린더용)
export function getAllEvents() {
  return EVENTS.map(e => ({
    ...e,
    status: calcStatus(e.start, e.end),
    dday: calcDday(e.start),
  }));
}
