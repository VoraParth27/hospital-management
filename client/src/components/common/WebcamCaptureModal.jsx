// client/src/components/common/WebcamCaptureModal.jsx
// Shared live-camera capture dialog — plain getUserMedia, no dependencies.
// Used anywhere a photo needs to be taken and saved as base64 (doctor
// patient management, receptionist patient details, etc.)
import { useState, useEffect, useRef } from 'react';
import { Camera, X, Loader2, AlertCircle } from 'lucide-react';

export default function WebcamCaptureModal({ onClose, onCapture }) {
  const videoRef  = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    navigator.mediaDevices?.getUserMedia?.({ video: { facingMode: 'user' } })
      .then(stream => {
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        setReady(true);
      })
      .catch(() => setError('Could not access the camera. Check your browser permissions.'));
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, []);

  const capture = () => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    onCapture(canvas.toDataURL('image/jpeg', 0.85));
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h3 className="text-sm font-bold text-gray-800">Capture Photo</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4">
          {error ? (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
              <AlertCircle className="w-8 h-8 text-red-400" />
              <p className="text-sm text-gray-500">{error}</p>
            </div>
          ) : (
            <div className="relative bg-gray-900 rounded-xl overflow-hidden aspect-video flex items-center justify-center">
              <video ref={videoRef} muted playsInline className="w-full h-full object-cover scale-x-[-1]" />
              {!ready && <Loader2 className="w-6 h-6 text-white animate-spin absolute" />}
            </div>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>
        <div className="flex gap-2 p-4 pt-0">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">
            Cancel
          </button>
          <button onClick={capture} disabled={!ready || !!error}
            className="flex-1 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2">
            <Camera className="w-4 h-4" /> Capture
          </button>
        </div>
      </div>
    </div>
  );
}
