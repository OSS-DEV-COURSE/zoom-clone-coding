# 05. Socket Room

## Socket.IO를 사용하는 이유

회의방에 입장한 사용자들이 같은 `roomId`를 기준으로 실시간 이벤트를 주고받기 위해 Socket.IO를 사용합니다. HTTP 요청/응답만으로는 입장과 퇴장 같은 양방향 실시간 알림을 다루기 어렵기 때문입니다.

## join-room 이벤트 흐름

1. RoomPage가 마운트되면 `useSocket` 훅이 Socket.IO client 연결을 생성합니다.
2. 연결이 완료되면 `join-room` 이벤트를 서버로 전송합니다.
3. payload에는 `roomId`, `userId`, `nickname`이 포함됩니다.
4. 서버는 `socket.join(roomId)`를 호출하고, socket에 사용자 정보를 저장합니다.
5. 같은 방의 다른 사용자들에게 `user-joined` 이벤트를 전송합니다.

## user-joined 이벤트 흐름

1. 새로운 사용자가 `join-room` 이벤트를 전송합니다.
2. 서버는 같은 `roomId`에 이미 연결되어 있는 다른 socket들에게 `user-joined` 이벤트를 보냅니다.
3. 클라이언트는 이를 수신해 `새 참가자 입장: {nickname}` 형식의 로그를 보여줍니다.

## user-left 이벤트 흐름

1. 사용자가 페이지를 떠나거나 socket 연결이 끊깁니다.
2. 서버는 같은 방의 다른 사용자들에게 `user-left` 이벤트를 보냅니다.
3. payload에는 `userId`가 포함됩니다.
4. 클라이언트는 이를 수신해 `참가자 퇴장: {userId}` 형식의 로그를 보여줍니다.

## userId 생성 방식

- `localStorage`의 `zoom-clone-user-id` 키를 먼저 확인합니다.
- 값이 있으면 재사용합니다.
- 값이 없으면 `crypto.randomUUID()`로 새 `userId`를 생성하고 `localStorage`에 저장합니다.

## 테스트 방법

1. 루트 디렉터리에서 서버와 클라이언트를 실행합니다.

```bash
npm run dev
```

2. 브라우저 탭 2개를 엽니다.
3. 같은 `roomId` 경로로 접속합니다.
4. 두 번째 탭이 들어오면 첫 번째 탭 우측 패널에 `새 참가자 입장: ...` 로그가 보이는지 확인합니다.
5. 두 번째 탭을 닫거나 다른 페이지로 이동합니다.
6. 첫 번째 탭 우측 패널에 `참가자 퇴장: ...` 로그가 보이는지 확인합니다.
