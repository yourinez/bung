# 붕어빵 틀 앞에 서게 된 사람들

타이포그래피와 스크롤로 인터뷰 발언을 전달하는 인터랙티브 저널리즘 인트로입니다. 별도 패키지 설치나 빌드 없이 HTML, CSS, JavaScript로 실행됩니다.

## 실행

이 폴더에서 다음 명령을 실행한 뒤 http://localhost:4173 에 접속합니다.

```sh
python3 -m http.server 4173
```

## 구성

- `index.html`: 네 개의 인터뷰 인용문, 기사 질문, 첫 인물 캡션
- `style.css`, `script.js`: 스크롤과 동기화된 밑줄, 명암 전환, 질문 배치와 인물 포커스
- `images/bungeoppang-sales.png`: 인물 소개를 위한 붕어빵 이미지

스크롤 위치만으로 화면 상태를 계산하므로 반대 방향으로 스크롤해도 같은 장면으로 돌아갑니다. 시스템에서 모션 줄이기를 켜면 전환 장면의 지지직 효과를 끕니다. 실제 취재 본문은 인트로 다음에 이어 붙일 수 있습니다.

붕어빵 이미지는 내장 ImageGen으로 제작했습니다.

> Photorealistic editorial cutout photograph of one Korean bungeoppang fish-shaped baked street pastry, viewed nearly from above, horizontal head left and fan tail right, authentic embossed fish scales and fin, irregular golden-brown crisp baked surface, soft neutral daylight, understated newspaper food photography. One whole pastry filling the frame with margin, sitting on genuinely transparent background, no other objects, no props, no lettering, no cast shadow.

## 공개 댓글

마지막 페이지의 댓글 게시판은 로그인 없이 한 장씩 붙이는 포스트잇입니다. 글은 Firebase의 Cloud Firestore에 저장됩니다.

연결하는 순서:

1. [Firebase 콘솔](https://console.firebase.google.com)에서 프로젝트를 만듭니다. Google 애널리틱스는 꺼도 됩니다.
2. Firestore Database에서 데이터베이스를 만듭니다. ID는 `(default)` 그대로, 위치는 서울(`asia-northeast3`), 시작 방식은 프로덕션 모드로 고릅니다.
3. Firestore의 ‘규칙’ 탭에 [firestore.rules](firestore.rules)의 내용을 통째로 붙여넣고 게시합니다.
4. 프로젝트 설정에서 웹 앱(`</>`)을 추가하고, 화면에 나오는 `projectId`와 `apiKey`를 [comments-config.js](comments-config.js)에 적습니다.

두 값은 웹페이지에 공개되는 식별자입니다. 읽고 쓰는 권한은 규칙이 정하며, 방문자는 200자 이하의 글과 12자 이하의 닉네임(선택)을 새로 붙일 수만 있고 고치거나 지울 수 없습니다. 부적절한 글은 Firebase 콘솔의 `comments`에서 지웁니다.

값이 비어 있으면 내 컴퓨터에서는 미리보기로 열려 그 브라우저에만 저장되고, 배포된 페이지에서는 ‘준비하고 있어요’로 표시됩니다.
