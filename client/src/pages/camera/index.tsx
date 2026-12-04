import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/icons';
import { saveCameraFiles, saveComposerResult } from '../home/composerState';
import './style.css';

/** 把 getUserMedia 的错误转成用户能看懂的提示 */
function cameraErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    switch (error.name) {
      case 'NotAllowedError':
        return '摄像头权限被拒绝，请在系统设置中允许应用访问摄像头';
      case 'NotFoundError':
        return '没有找到可用的摄像头';
      case 'NotReadableError':
        return '摄像头被其他程序占用，请关闭后重试';
      case 'OverconstrainedError':
        return '摄像头不支持请求的分辨率';
      default:
        return error.message || '无法启动摄像头';
    }
  }
  return error instanceof Error ? error.message : '无法启动摄像头';
}

/** 最大放大倍数 */
const MAX_ZOOM = 4;

/** 摄像头朝向：environment 后置，user 前置 */
type CameraFacing = 'environment' | 'user';

/** 拍照页：进入时启动摄像头，点击快门截取当前画面，支持双指 / 滚轮缩放 */
function Camera() {
  const navigate = useNavigate();
  const pageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  /** 启动序号，用于丢弃过期的 getUserMedia 结果（StrictMode 重复执行 / 快速重试） */
  const requestIdRef = useRef(0);

  const [starting, setStarting] = useState(true);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  /** 本次拍照结果：一次只保留一张，重拍会替换 */
  const [shot, setShot] = useState<{ url: string; file: File } | null>(null);
  const [facingMode, setFacingMode] = useState<CameraFacing>('environment');
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);

  /** 更新缩放倍数，限制在 1~MAX_ZOOM，并同步给手势回调 */
  const applyZoom = useCallback((next: number) => {
    const clamped = Math.min(MAX_ZOOM, Math.max(1, next));
    zoomRef.current = clamped;
    setZoom(clamped);
  }, []);

  /** 停止摄像头并释放轨道 */
  const stopCamera = useCallback(() => {
    requestIdRef.current += 1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setReady(false);
  }, []);

  /** 启动摄像头，必须在 video 挂载后调用；facing 为前后摄像头朝向 */
  const startCamera = useCallback(async (facing: CameraFacing) => {
    setStarting(true);
    setError('');
    stopCamera();
    const requestId = ++requestIdRef.current;
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('当前环境不支持摄像头');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          width: { ideal: 1280 },
          height: { ideal: 960 },
          facingMode: facing,
        },
      });

      // 期间被卸载或重新启动，丢弃这次的结果
      if (requestId !== requestIdRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      video.srcObject = stream;
      // 自动播放可能被浏览器拦截，忽略失败，等用户交互
      await video.play().catch(() => {});
      setReady(true);
    } catch (err) {
      setError(cameraErrorMessage(err));
    } finally {
      setStarting(false);
    }
  }, [stopCamera]);

  // 首次进入和切换前后摄像头时重新启动；切换时先由清理函数停掉旧流
  useEffect(() => {
    void startCamera(facingMode);
    return () => {
      stopCamera();
    };
  }, [facingMode, startCamera, stopCamera]);

  // 离开页面或替换预览图时释放旧的 object URL
  useEffect(() => {
    if (!shot) return;
    return () => URL.revokeObjectURL(shot.url);
  }, [shot]);

  // 双指捏合 / 鼠标滚轮缩放。用原生监听是因为需要 preventDefault（React 的 wheel/touch 监听是被动的）
  useEffect(() => {
    const element = pageRef.current;
    if (!element) return;

    let pinching = false;
    let pinchStartDistance = 0;
    let pinchStartZoom = 1;

    const touchDistance = (touches: TouchList): number => {
      const [a, b] = [touches[0], touches[1]];
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };

    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 2) return;
      pinching = true;
      pinchStartDistance = touchDistance(event.touches);
      pinchStartZoom = zoomRef.current;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!pinching || event.touches.length !== 2 || pinchStartDistance <= 0) return;
      event.preventDefault();
      applyZoom((pinchStartZoom * touchDistance(event.touches)) / pinchStartDistance);
    };

    const handleTouchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) pinching = false;
    };

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      applyZoom(zoomRef.current * Math.exp(-event.deltaY * 0.002));
    };

    element.addEventListener('touchstart', handleTouchStart, { passive: false });
    element.addEventListener('touchmove', handleTouchMove, { passive: false });
    element.addEventListener('touchend', handleTouchEnd);
    element.addEventListener('touchcancel', handleTouchEnd);
    element.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
      element.removeEventListener('touchcancel', handleTouchEnd);
      element.removeEventListener('wheel', handleWheel);
    };
  }, [applyZoom]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !ready || video.videoWidth === 0) return;

    // 按当前缩放倍数从画面中心裁剪，保证拍到的就是看到的部分
    const scale = zoomRef.current;
    const sourceWidth = video.videoWidth / scale;
    const sourceHeight = video.videoHeight / scale;
    const sourceX = (video.videoWidth - sourceWidth) / 2;
    const sourceY = (video.videoHeight - sourceHeight) / 2;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(sourceWidth);
    canvas.height = Math.round(sourceHeight);
    const context = canvas.getContext('2d');
    if (!context) return;

    context.drawImage(
      video,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
        setShot({ url: URL.createObjectURL(blob), file });
      },
      'image/jpeg',
      0.9,
    );
  };

  const handleRetake = () => {
    setShot(null);
  };

  /** 确认使用这张照片：带回首页，然后返回 */
  const handleUsePhoto = () => {
    if (!shot) return;
    saveCameraFiles([shot.file]);
    saveComposerResult({ action: 'camera' });
    navigate('/');
  };

  /** 前后摄像头切换 */
  const toggleFacing = () => {
    applyZoom(1);
    setShot(null);
    setFacingMode((current) => (current === 'environment' ? 'user' : 'environment'));
  };

  return (
    <div className="camera-page" ref={pageRef}>
      <video
        ref={videoRef}
        className="camera-video"
        style={{ transform: `scale(${zoom})` }}
        autoPlay
        playsInline
        muted
      />

      {shot && <img className="camera-preview" src={shot.url} alt="拍摄预览" />}

      {zoom > 1 && (
        <button
          type="button"
          className="camera-zoom-badge"
          aria-label="恢复原始大小"
          onClick={() => applyZoom(1)}
        >
          {zoom.toFixed(1)}x
        </button>
      )}

      <header className="camera-header">
        <button
          type="button"
          className="camera-back"
          aria-label="返回"
          onClick={() => navigate('/')}
        >
          <Icon name="chevron-left" size={22} />
        </button>
        <span className="camera-title">拍照</span>
        {!shot && (
          <button
            type="button"
            className="camera-switch"
            aria-label="切换前后摄像头"
            onClick={toggleFacing}
          >
            <Icon name="regenerate" size={22} />
          </button>
        )}
      </header>

      {error && (
        <div className="camera-error">
          <p>{error}</p>
          <button
            type="button"
            className="camera-retry"
            onClick={() => startCamera(facingMode)}
          >
            重试
          </button>
        </div>
      )}

      {!error && starting && !ready && <p className="camera-hint">正在启动摄像头...</p>}

      <div className="camera-controls">
        {shot ? (
          <>
            <button
              type="button"
              className="camera-action camera-retake"
              aria-label="重拍"
              onClick={handleRetake}
            >
              <Icon name="regenerate" size={34} />
            </button>
            <button
              type="button"
              className="camera-action camera-confirm"
              aria-label="使用照片"
              onClick={handleUsePhoto}
            >
              <Icon name="check" size={34} />
            </button>
          </>
        ) : (
          <button
            type="button"
            className="camera-shutter"
            aria-label="拍照"
            onClick={handleCapture}
            disabled={!ready}
          />
        )}
      </div>
    </div>
  );
}

export default Camera;
