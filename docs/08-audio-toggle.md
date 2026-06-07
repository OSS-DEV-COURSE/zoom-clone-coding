# 08. Audio Toggle

## MediaStreamTrack enabled 속성의 의미

`MediaStreamTrack.enabled`는 트랙 자체를 종료하지 않고 전송 여부만 켜고 끄는 값입니다. 오디오 트랙에서 `enabled = false`로 바꾸면 마이크 입력은 유지한 채 상대방에게 음성이 전달되지 않는 음소거 상태가 됩니다.

## 마이크 ON/OFF 구현 방식

1. `RoomPage`에서 `isAudioEnabled` 상태를 `true`로 시작합니다.
2. 마이크 버튼을 누르면 `isAudioEnabled`를 반전시킵니다.
3. `useEffect`에서 `localStream.getAudioTracks()`를 순회하면서 모든 오디오 트랙의 `track.enabled`를 현재 상태와 맞춥니다.
4. `track.stop()`은 사용하지 않고, 음소거에 필요한 최소 제어만 수행합니다.

## ControlBar와 연결한 방식

- `ControlBar`는 `isAudioEnabled`와 `onToggleAudio` props를 받습니다.
- 마이크가 켜져 있으면 버튼 텍스트를 `음소거`로 표시합니다.
- 마이크가 꺼져 있으면 버튼 텍스트를 `음소거 해제`로 표시합니다.
- 꺼진 상태에서는 버튼에 `inactive` 스타일을 적용해 시각적으로 구분합니다.

## 테스트 방법

1. 루트 디렉터리에서 개발 서버를 실행합니다.

```bash
npm run dev
```

2. 회의방에 입장한 뒤 하단의 마이크 버튼이 처음에는 `음소거`로 보이는지 확인합니다.
3. 버튼을 한 번 누른 뒤 오디오 트랙의 `enabled` 값이 `false`로 바뀌는지 확인합니다.
4. 버튼 텍스트가 `음소거 해제`로 바뀌는지 확인합니다.
5. 다시 한 번 누른 뒤 `enabled`가 `true`로 복구되는지 확인합니다.
6. 두 명 이상이 접속한 경우 다른 참가자 화면의 이벤트 영역에 음소거 변경 로그가 표시되는지 확인합니다.

## 주의사항

- `track.stop()`은 트랙을 완전히 종료하므로 음소거 기능에 사용하면 안 됩니다.
- 음소거는 반드시 `track.enabled = false` 방식으로 구현해야 다시 즉시 켤 수 있습니다.
