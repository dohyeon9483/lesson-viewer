# Lesson Viewer

로컬 HTML 슬라이드 교안을 띄워서 볼 수 있는 Electron 기반 플로팅 뷰어입니다.

## 기능

- 로컬 `.html`, `.htm` 교안 파일 열기
- 프레임 없는 플로팅 창에서 슬라이드 보기
- 이전 / 다음 슬라이드 이동
- 전체화면 전환
- 항상 위 고정
- 포인터 강조 및 화면 필기
- 교안별 마지막 슬라이드 위치 기억

## 개발 환경에서 실행

필수 환경:

- Windows
- Node.js
- npm

의존성 설치:

```bash
npm install
```

앱 실행:

```bash
npm start
```

## 포터블 EXE 빌드

Windows용 포터블 실행 파일 생성:

```bash
npm run dist
```

빌드 결과물:

- `dist/Lesson Viewer 0.1.0.exe`
- `dist/win-unpacked/`

## 배포용 폴더

바로 공유할 수 있는 폴더는 아래 위치에 생성됩니다.

- `dist/Lesson Viewer Portable`

포함 내용:

- `Lesson Viewer.exe`
- `README.md`
- `lesson-files/`

권장 배포 절차:

1. `lesson-files/` 안에 교안 HTML 파일을 넣습니다.
2. 교안이 이미지, CSS, JS, 폰트 등 다른 리소스를 사용하면 함께 복사합니다.
3. 상대경로가 깨지지 않도록 원래 폴더 구조를 유지합니다.
4. `Lesson Viewer Portable` 폴더 전체를 ZIP으로 압축합니다.
5. ZIP 파일을 사용자에게 전달합니다.

## 사용자 입장에서 교안 여는 방법

사용자는 다음 중 하나로 교안을 열 수 있습니다.

- `Lesson Viewer.exe` 실행
- `Ctrl+O`를 눌러 HTML 교안 열기
- HTML 파일을 창 위로 드래그 앤 드롭

## 단축키

- `Ctrl+O` : 파일 열기
- `Left / Right` : 이전 / 다음 슬라이드
- `F / Esc` : 전체화면 켜기 / 끄기
- `Ctrl+T` : 항상 위 고정
- `Ctrl+R` : 교안 새로고침
- `Ctrl+1` : 포인터 / 필기 켜기 / 끄기
- `Ctrl+2` : 필기 지우기
- `Ctrl+3` : 필기 색상 변경

## 참고

- Windows 전용입니다.
- 포터블 EXE는 코드 서명이 되어 있지 않아 처음 실행 시 SmartScreen 경고가 나올 수 있습니다.
- 신뢰할 수 있는 로컬 HTML 파일만 열어 사용하세요.
