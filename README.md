# ASTRA Landing

ASTRA 수능 수학 콘텐츠 제작 랜딩페이지입니다. 빌드 단계가 없는 정적 사이트로, Vercel에 그대로 배포할 수 있습니다.

## 구성

- `index.html` — Hero, 비전 흐름, Create Contents, 제작 프로세스, Recruit, Notice, Contact, Footer
- `styles.css` — 다크 블루 테마, 레이아웃, 반응형 스타일
- `enhancements.css` — 문의 폼, 푸터 정보, 공지 상세 등 보완 스타일
- `app.js` — 헤더 상태, 모바일 메뉴, 비전 흐름, Process 탭, Notice 필터, 뷰 전환
- `enhancements.js` — 뷰별 제목, 문의 폼 검증 및 메일 연결, Notice 펼침, 맨 위로 버튼
- `assets/` — ASTRA 로고와 Instrument Serif Italic 폰트
- `vercel.json` — 보안 헤더, 정적 자산 캐시, clean URL 설정
- `og-image.svg`, `robots.txt`, `sitemap.xml` — 공유 미리보기와 검색 색인용 파일

## 로컬 확인

```bash
python -m http.server 4173
```

브라우저에서 `http://localhost:4173`을 엽니다.

## Vercel 배포

1. 이 저장소를 GitHub에 푸시합니다.
2. Vercel에서 저장소를 Import Project로 불러옵니다.
3. Framework Preset은 **Other**로 두고, Build Command와 Output Directory는 비워 둡니다.
4. 배포 후 발급된 도메인(예: `astra.vercel.app`)을 `sitemap.xml`의 `https://astra.example` 자리와 `robots.txt`에 맞춰 바꿉니다.

프레임워크 없이 루트의 정적 파일을 서빙하므로 별도 설정이 필요 없습니다. `vercel.json`이 보안 헤더와 캐시만 담당합니다.

## 동작

- 헤더는 상단에 고정되며 섹션 테마에 따라 밝기 상태가 바뀝니다.
- Our Service, Recruit, Notice는 각각 별도 뷰로 전환되고 주소 해시가 함께 바뀝니다.
- Process 탭과 Notice 분류는 키보드 방향키, Home, End로 이동할 수 있습니다.
- Create Contents와 Recruit 카드는 모든 화면 크기에서 같은 내부 구조를 유지합니다. 중간 크기에서는 2열 배치되고 세 번째 카드는 한 줄 전체를 차지합니다.
- Notice 행을 클릭하면 공지 본문이 제자리에서 펼쳐집니다.
- 문의 폼은 필수 항목을 검사한 뒤 작성 내용으로 채워진 메일을 엽니다. JS가 꺼져 있어도 메일 폼으로 동작합니다.

## 배포 전 확인

- 문의 메일 주소(`contact@astra.example`)를 실제 주소로 교체하세요.
- 지원 문의 메일 주소(`recruit@astra.example`)를 실제 주소로 교체하세요.
- 발급 도메인으로 `sitemap.xml`의 `https://astra.example`를 교체하세요.

## 기준

- 데스크톱, 태블릿, 모바일 화면에서 가로 스크롤 없이 확인했습니다.
