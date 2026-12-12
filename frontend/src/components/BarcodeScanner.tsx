import { useEffect, useRef, useState } from 'react'

interface BarcodeScannerProps {
  onScan: (barcode: string) => void
}

interface DetectedBarcode {
  rawValue: string
}

interface NativeBarcodeDetector {
  detect: (source: HTMLVideoElement) => Promise<DetectedBarcode[]>
}

type BarcodeDetectorWindow = Window & {
  BarcodeDetector?: new (options?: { formats: string[] }) => NativeBarcodeDetector
}

export default function BarcodeScanner({ onScan }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const onScanRef = useRef(onScan)
  const [active, setActive] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { onScanRef.current = onScan }, [onScan])
  useEffect(() => {
    if (!active) return

    let stream: MediaStream | undefined
    let cancelled = false
    let frame = 0
    const start = async () => {
      const Detector = (window as BarcodeDetectorWindow).BarcodeDetector
      if (!Detector) {
        setError('Camera barcode scanning is not supported in this browser. Use a USB scanner instead.')
        setActive(false)
        return
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Camera access is unavailable. Use a secure connection or a USB scanner.')
        setActive(false)
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (cancelled || !videoRef.current) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        // Poll the camera video stream every 250ms using the browser BarcodeDetector API until a code is decoded.
        const detector = new Detector({ formats: ['ean_13', 'ean_8', 'code_128', 'upc_a', 'upc_e', 'qr_code'] })
        const scanFrame = async () => {
          if (cancelled || !videoRef.current) return
          try {
            const results = await detector.detect(videoRef.current)
            const value = results[0]?.rawValue
            if (value) {
              onScanRef.current(value)
              setActive(false)
              return
            }
          } catch {
            setError('Unable to read a barcode from the camera stream.')
            setActive(false)
            return
          }
          frame = window.setTimeout(() => void scanFrame(), 250)
        }
        void scanFrame()
      } catch {
        setError('Camera permission was denied or the camera could not be opened.')
        setActive(false)
      }
    }

    void start()
    return () => {
      cancelled = true
      window.clearTimeout(frame)
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [active])

  return (
    <div className="camera-scanner">
      <button className="btn secondary" type="button" onClick={() => { setError(''); setActive((value) => !value) }}>
        {active ? 'Stop camera' : 'Scan with camera'}
      </button>
      {error && <p className="error">{error}</p>}
      {active && <video ref={videoRef} className="scanner-video" muted playsInline />}
    </div>
  )
}
