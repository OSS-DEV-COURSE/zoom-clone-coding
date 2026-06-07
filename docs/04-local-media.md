# 04. Local Media

## getUserMedia 사용 이유

회의방에 입장한 사용자의 카메라와 마이크 장치에 접근해 브라우저에서 직접 `MediaStream`을 받아오기 위해 `navigator.mediaDevices.getUserMedia`를 사용합니다.

## useMediaStream 훅 구조

- `client/src/hooks/useMediaStream.ts`
- 반환값
  - `localStream: MediaStream | null`
  - `isLoading: boolean`
  - `error: string | null`
- 내부에서 `getUserMedia({ video: true, audio: true })`를 호출하고, 성공 시 스트림을 상태에 저장합니다.
- 권한 거부나 장치 오류가 발생하면 사용자에게 보여줄 에러 메시지로 변환합니다.

## MediaStream을 video 태그에 연결하는 방식

- `VideoTile` 컴포넌트에서 `video` 요소의 ref를 사용합니다.
- `useEffect` 안에서 `videoElement.srcObject = stream` 형태로 `MediaStream`을 연결합니다.
- 로컬 비디오는 `muted` 속성을 사용해 자신의 목소리가 다시 재생되지 않도록 막습니다.

## 컴포넌트 언마운트 시 track을 stop해야 하는 이유

- 카메라와 마이크 장치는 브라우저가 계속 점유하고 있을 수 있습니다.
- 페이지를 벗어났는데도 track을 정리하지 않으면 장치 표시등이 계속 켜지거나, 다음 진입 시 장치 충돌이 생길 수 있습니다.
- 그래서 `useMediaStream`의 cleanup에서 모든 track에 대해 `stop()`을 호출합니다.

## 테스트 방법

1. 루트 디렉터리에서 클라이언트를 실행합니다.

```bash
npm run dev:client
```

2. HomePage에서 닉네임을 입력하고 회의방으로 이동합니다.
3. 브라우저 권한 팝업이 뜨면 카메라/마이크를 허용합니다.
4. 내 영상이 회의 화면 영역에 표시되는지 확인합니다.
5. 권한을 거부했을 때 에러 메시지가 보이는지 확인합니다.
6. 다른 페이지로 이동하거나 탭을 닫은 뒤 카메라 표시등이 꺼지는지 확인합니다.
