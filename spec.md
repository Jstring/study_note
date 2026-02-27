# Study Note — PRD (Product Requirements Document)

## 개요
macOS용 Electron 메모장 앱. 개인용 메모 CRUD, 리스트 관리, 투두 알림 기능 제공.

---

## 기술 스택

| 레이어 | 선택 |
|---|---|
| 프레임워크 | Electron 40 |
| 프론트엔드 | Vanilla HTML/CSS/JS (빌드 도구 없음) |
| 데이터 저장 | electron-store@8 (JSON 파일) |
| 알림 | Electron 내장 Notification API |
| 스케줄링 | 60초 setInterval 체크 루프 |

---

## 기능 명세

### 1. 메모 CRUD
- 메모 생성 (제목, 본문)
- 메모 수정 (제목, 본문, 투두)
- 메모 삭제 (확인 다이얼로그 포함)
- 데이터는 앱 재시작 후에도 유지

### 2. 메모 리스트 관리
- 왼쪽 사이드바에 전체 메모 목록 표시
- 제목 기준 검색 필터
- 최신 수정 순 정렬
- 메모 선택 시 오른쪽 에디터에 내용 표시

### 3. 투두 & 알림
- 메모 내 투두 항목 추가/삭제/체크
- 투두별 알림 시간 설정 (datetime-local)
- 설정 시간 도래 시 macOS 네이티브 알림 발송
- 중복 알림 방지 (notified 플래그)
- 알림 시간 변경 시 notified 초기화
- 앱 재시작 시 밀린 알림 즉시 처리

---

## 데이터 모델

저장 위치: `~/Library/Application Support/study_note/config.json`

```json
{
  "memos": [
    {
      "id": "uuid",
      "title": "string",
      "content": "string",
      "todos": [
        {
          "id": "uuid",
          "text": "string",
          "done": false,
          "remindAt": "ISO8601 | null",
          "notified": false
        }
      ],
      "createdAt": "ISO8601",
      "updatedAt": "ISO8601"
    }
  ]
}
```

---

## 프로젝트 구조

```
study_note/
  package.json
  .gitignore
  spec.md              # 이 문서
  main.js              # Electron 메인 프로세스 (진입점)
  preload.js           # Context bridge (보안 IPC)
  src/
    index.html         # 앱 HTML
    styles.css         # 스타일
    renderer.js        # 프론트엔드 로직
  lib/
    store.js           # 데이터 접근 계층
    notifier.js        # 알림 스케줄링
```

---

## IPC 통신

| 방향 | 채널 | 설명 |
|---|---|---|
| Renderer → Main | `memo:list` | 전체 메모 조회 |
| Renderer → Main | `memo:create` | 메모 생성 |
| Renderer → Main | `memo:update` | 메모 수정 |
| Renderer → Main | `memo:delete` | 메모 삭제 |
| Main → Renderer | `notification:fired` | 알림 발송 후 UI 갱신 |

---

## 키보드 단축키

| 단축키 | 기능 |
|---|---|
| `Cmd+N` | 새 메모 |
| `Cmd+S` | 저장 |

---

## UI 레이아웃

```
+------------------+-----------------------------------+
| 사이드바 (260px)  | 에디터                             |
|                  |                                   |
| [+ 새 메모]       | 제목: [____________]              |
| [검색: ___]       |                                   |
|                  | 본문:                              |
| > 메모 1          | [                    ]            |
|   메모 2          |                                   |
|   메모 3          | 할 일:                             |
|                  | [x] 항목 1                         |
|                  | [ ] 항목 2  [알림 시간]  [x]        |
|                  | [+ 추가]                           |
|                  |                                   |
|                  | [저장]  [삭제]                      |
+------------------+-----------------------------------+
```

---

## 알려진 제한사항

- VS Code 터미널에서 실행 시 `ELECTRON_RUN_AS_NODE` 환경변수 충돌 → start 스크립트에 `unset ELECTRON_RUN_AS_NODE` 포함
- 알림 정밀도: 최대 60초 오차 (체크 루프 간격)
- 자동 저장 미지원 (수동 저장 필요)
