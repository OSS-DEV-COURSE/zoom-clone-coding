# 03. Room Layout

## RoomPage의 역할

RoomPage는 사용자가 `/room/:roomId` 경로로 입장했을 때 회의방의 기본 화면 구조를 보여주는 페이지입니다. 이번 단계에서는 실제 통신이나 미디어 연결 없이 회의 화면의 레이아웃 뼈대만 구성합니다.

## roomId를 가져오는 방식

- React Router의 `useParams`를 사용합니다.
- URL의 `/room/:roomId` 파라미터에서 `roomId` 값을 읽어 화면 상단과 기본 정보 패널에 표시합니다.

## nickname을 가져오는 방식

- `localStorage`의 `zoom-clone-nickname` 키에서 닉네임을 읽습니다.
- 닉네임이 없으면 회의방으로 바로 진입하지 못하도록 HomePage로 다시 이동시킵니다.

## 현재 구성한 컴포넌트 구조

- `client/src/pages/RoomPage.tsx`
  - 회의방 전체 레이아웃과 `roomId`, `nickname` 표시를 담당합니다.
- `client/src/components/VideoGrid.tsx`
  - 중앙 회의 화면 영역을 담당합니다.
- `client/src/components/ControlBar.tsx`
  - 하단 마이크, 비디오, 채팅, 나가기 버튼 UI를 담당합니다.
- `client/src/styles/RoomPage.css`
  - 어두운 배경, 영상 영역, 우측 패널, 하단 컨트롤바 스타일을 담당합니다.

## 다음 단계에서 구현할 내용

- 카메라/마이크 권한 요청
- 로컬 비디오 스트림 표시
- Socket.IO 연결
- 참가자 목록 또는 채팅 패널 실제 데이터 연결
