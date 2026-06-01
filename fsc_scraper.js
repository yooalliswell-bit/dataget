const axios = require('axios');
const cheerio = require('cheerio');
const https = require('https'); // SSL 인증서 우회를 위해 Node.js 기본 모듈 추가

// 1. 수집 대상 URL (금융위원회 보도자료 게시판)
const TARGET_URL = 'https://www.fsc.go.kr/no010101'; 
const BASE_URL = 'https://www.fsc.go.kr';

// 2. 검색하고자 하는 특정 단어(키워드) 목록 설정
const SEARCH_KEYWORDS = ['핀테크', '혁신', '보안', '데이터', '지원', '금융'];

// [추가된 부분] 공공기관 사이트의 엄격한 SSL 인증서 오류를 무시하는 에이전트 설정
const httpsAgent = new https.Agent({  
  rejectUnauthorized: false 
});

async function scrapeFscWithKeywords() {
  console.log(`[*] 데이터 수집 시작: ${TARGET_URL}`);
  console.log(`[*] 필터링 키워드: ${SEARCH_KEYWORDS.join(', ')}\n`);

  try {
    // [수정된 부분] 실제 크롬 브라우저와 동일한 수준의 헤더(Headers) 추가
    const { data } = await axios.get(TARGET_URL, {
      httpsAgent: httpsAgent,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Sec-Fetch-User': '?1'
      },
      timeout: 15000 // 응답 대기 시간 15초로 넉넉하게 연장
    });

    const $ = cheerio.load(data);
    const results = [];

    // 3. HTML 파싱 (금융위원회 보도자료 제목 부분의 CSS 선택자)
    const listItems = $('.subject a'); 

    if (listItems.length === 0) {
      console.log('[!] 항목을 찾지 못했습니다. 사이트 구조가 변경되었을 수 있습니다.');
      return;
    }

    // 4. 추출 및 키워드 필터링
    listItems.each((index, element) => {
      const title = $(element).text().trim();
      let link = $(element).attr('href');

      if (link && !link.startsWith('http')) {
        link = BASE_URL + link;
      }

      const hasKeyword = SEARCH_KEYWORDS.some(keyword => title.includes(keyword));

      if (hasKeyword && title && link) {
        results.push({
          institution: '금융위원회',
          title: title,
          url: link
        });
      }
    });

    // 5. 결과 출력
    console.log(`[+] 총 ${results.length}건의 관련 데이터를 찾았습니다.\n`);
    console.log(results);

  } catch (error) {
    console.error(`[오류] 스크래핑 실패:`, error.message);
    if (error.response) {
      console.error(`HTTP 상태 코드: ${error.response.status}`);
    }
  }
}

scrapeFscWithKeywords();