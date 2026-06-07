import { useEffect, useState } from 'react'

type UseMediaStreamResult = {
  localStream: MediaStream | null
  isLoading: boolean
  error: string | null
}

function getMediaErrorMessage(error: unknown) {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError') {
      return '카메라 또는 마이크 권한이 거부되었습니다.'
    }

    if (error.name === 'NotFoundError') {
      return '사용 가능한 카메라 또는 마이크 장치를 찾을 수 없습니다.'
    }

    if (error.name === 'NotReadableError') {
      return '카메라 또는 마이크를 다른 앱이 사용 중입니다.'
    }
  }

  return '카메라와 마이크를 초기화하는 중 오류가 발생했습니다.'
}

export function useMediaStream(): UseMediaStreamResult {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true
    let currentStream: MediaStream | null = null

    async function requestMedia() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('이 브라우저는 카메라와 마이크 접근을 지원하지 않습니다.')
        setIsLoading(false)
        return
      }

      try {
        setIsLoading(true)
        setError(null)

        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        })

        if (!isMounted) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }

        currentStream = stream
        setLocalStream(stream)
      } catch (nextError) {
        if (!isMounted) {
          return
        }

        setError(getMediaErrorMessage(nextError))
        setLocalStream(null)
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    requestMedia()

    return () => {
      isMounted = false
      currentStream?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  return {
    localStream,
    isLoading,
    error,
  }
}
