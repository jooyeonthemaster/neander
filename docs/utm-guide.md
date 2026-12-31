# 링크 꼬리표(utm) 규칙

밖에 거는 neander.co.kr 링크에는 아래 꼬리표를 붙인다. 그래야 관리자 「유입 분석」과 「문의함」에서 어느 링크가 문의를 만들었는지 보인다.
`utm_source` 값은 [src/lib/analytics/sources.ts](../src/lib/analytics/sources.ts)의 소스 이름과 별칭에 맞춘 것이라, 다른 철자로 쓰면 따로 집계된다.

## 채널별 값

| 링크를 거는 곳 | 붙일 값 | 관리자 화면 표시 |
|---|---|---|
| 네이버 블로그 글 본문 | `utm_source=naver_blog&utm_medium=blog&utm_campaign=글주제` | 캠페인(UTM) · 네이버 블로그 |
| 스마트스토어 상품 상세의 견적 링크 | `utm_source=smartstore&utm_medium=store&utm_campaign=상품명` | 캠페인(UTM) · 네이버 스마트스토어 |
| 스마트플레이스 홈페이지 링크 | `utm_source=place&utm_medium=local` | 캠페인(UTM) · 네이버 지도·플레이스 |
| 네이버 클립 | `utm_source=clip&utm_medium=video&utm_campaign=영상주제` | 캠페인(UTM) · 네이버 클립 |
| 인스타그램 프로필 | `utm_source=instagram&utm_medium=profile` | 캠페인(UTM) · Instagram |
| 카카오 채널 (소개 링크 · 메시지) | `utm_source=kakao&utm_medium=channel&utm_campaign=메시지주제` | 캠페인(UTM) · 카카오 |
| 회사소개서 PDF 안의 링크 | `utm_source=brochure_pdf&utm_medium=pdf&utm_campaign=2026-12` (판 연월) | 캠페인(UTM) · 회사소개서 PDF |
| 포트폴리오 PDF 안의 링크 | `utm_source=portfolio_pdf&utm_medium=pdf&utm_campaign=2026-12` | 캠페인(UTM) · 포트폴리오 PDF |
| 메일 서명 | `utm_source=mail_signature&utm_medium=email` | 이메일 · 메일 서명 |
| 보도자료 | `utm_source=press&utm_medium=pr&utm_campaign=보도자료주제` | 캠페인(UTM) · 보도자료 |

예: `https://neander.co.kr/quote?utm_source=smartstore&utm_medium=store&utm_campaign=ai포토부스`

## 지킬 것

- 소문자로 쓰고, 띄어쓰기 대신 `-`를 쓴다. 한글도 된다. 값 하나는 100자까지 남는다.
- `utm_medium`에 `cpc` · `ppc` · `paid` · `sa`는 **돈을 낸 광고에만** 쓴다. 이 값이 있으면 「검색 광고」로 잡힌다.
- 주소에 이미 `?`가 있으면 `&`로 이어 붙인다. (`/quote?service=ai-photo-booth&utm_source=…`)
- 우리 사이트 안의 링크에는 붙이지 않는다. 방문이 둘로 나뉘고 원래 유입이 가려진다.
- 꼬리표에 고객 이름 · 전화번호 · 이메일을 넣지 않는다.

## 파워링크 (네이버 검색광고)

**자동 추적 파라미터를 켠다.** 광고 관리 화면에서 캠페인의 고급옵션 → 추적 기능 → 「자동 추적 URL 파라미터」를 켜면, 클릭할 때마다 네이버가 주소 뒤에 아래 값을 붙인다. 캠페인마다 따로 켜야 한다. 화면 이름은 네이버 개편에 따라 다를 수 있다.

| 값 | 뜻 | 쓰이는 곳 |
|---|---|---|
| `n_keyword` | 광고에 등록한 키워드 | 문의함 · 분석 화면의 검색어 |
| `n_query` | 실제로 검색한 말 | `n_keyword`가 없을 때 검색어 |
| `n_ad_group` · `n_rank` | 광고그룹 ID · 노출 순위 | 문의 문서의 `ad_group` · `ad_rank` |
| `n_media` | 매체 번호 | 광고 클릭인지 구분 |

**최종 URL에는 utm도 함께 붙인다.**

`utm_source=naver&utm_medium=cpc&utm_campaign=캠페인이름`

- 자동 추적 값에는 사람이 읽을 캠페인 이름이 없다. `utm_campaign`이 있어야 「캠페인」 표에 이름이 나온다.
- 자동 추적을 켜는 것을 잊은 캠페인도 「검색 광고」로 잡힌다. 다만 이때는 등록 키워드를 알 수 없다.
- 둘 다 있으면 자동 추적 값이 우선해 소스가 「네이버 검색광고」가 된다. 두 번 세지 않는다.
- `utm_term`은 넣지 않는다. 키워드는 `n_keyword`가 채운다.

켠 뒤에는 광고를 한 번 눌러 주소에 `n_keyword=`가 붙는지 확인한다. (클릭 비용 1회)
