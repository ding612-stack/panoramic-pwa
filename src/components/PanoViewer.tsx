import { useEffect, useRef } from 'react';
import { Viewer } from '@photo-sphere-viewer/core';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import { CompassPlugin } from '@photo-sphere-viewer/compass-plugin';
import { GyroscopePlugin } from '@photo-sphere-viewer/gyroscope-plugin';
import { PanoramaItem } from '../db/panoDb';
import { CompassIcon, X } from 'lucide-react';

import '@photo-sphere-viewer/core/index.css';
import '@photo-sphere-viewer/markers-plugin/index.css';
import '@photo-sphere-viewer/compass-plugin/index.css';

interface PanoViewerProps {
  panoItem: PanoramaItem;
  onClose: () => void;
}

export default function PanoViewer({ panoItem, onClose }: PanoViewerProps) {
  const viewerContainerRef = useRef<HTMLDivElement>(null);
  const viewerInstanceRef = useRef<Viewer | null>(null);

  useEffect(() => {
    if (!viewerContainerRef.current) return;

    // Resolve panorama source
    const hasBlob = !!panoItem.panoramaBlob;
    const panoramaUrl = hasBlob 
      ? URL.createObjectURL(panoItem.panoramaBlob!) 
      : (panoItem.panoramaUrl || '');

    // Initialize Photo Sphere Viewer
    const viewer = new Viewer({
      container: viewerContainerRef.current,
      panorama: panoramaUrl,
      caption: `<b>${panoItem.title}</b> — Taken on ${panoItem.date} (${panoItem.cameraModel})`,
      loadingImg: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCIgdmlld0JveD0iMCAwIDI0IDI0Ij48cGF0aCBmaWxsPSIjMDZiNmQ0IiBkPSJNMTIsMkEyLDEwLDAsMCwwLDIsMTJBMiwxMCwwLDAsMCwxMiwyMkEyLDEwLDAsMCwwLDIyLDEyQTIsMTAsMCwwLDAsMTIsMk0xMiw0QTMsOCwwLDAsMSwxNSwxMkEzLDgsMCwwLDEsMTIsMjBBMyw4LDAsMCwxLDksMTJBMyw4LDAsMCwxLDEyLDRNIi8+PC9zdmc+',
      defaultZoomLvl: 30,

      touchmoveTwoFingers: false,
      mousewheelCtrlKey: false,
      navbar: [
        'autorotate',
        'zoom',
        'move',
        'gyroscope',
        'caption',
        'fullscreen',
      ],
      plugins: [
        [CompassPlugin, {
          size: '120px',
          position: 'top left',
          navigation: true,
        }],
        [MarkersPlugin, {
          markers: panoItem.markers || []
        }],
        [GyroscopePlugin, {
          touchmode: true,
          absolutePosition: true,
        }]
      ]
    });

    viewerInstanceRef.current = viewer;

    // Cleanup on unmount
    return () => {
      if (viewerInstanceRef.current) {
        viewerInstanceRef.current.destroy();
      }
      if (hasBlob) {
        URL.revokeObjectURL(panoramaUrl);
      }
    };
  }, [panoItem]);

  // Request gyroscope access trigger
  const requestGyro = async () => {
    if (!viewerInstanceRef.current) return;
    const gyroPlugin = viewerInstanceRef.current.getPlugin(GyroscopePlugin) as any;
    if (!gyroPlugin) return;

    try {
      // Chrome/Safari DeviceOrientation API permission request
      const req = (DeviceOrientationEvent as any).requestPermission;
      if (typeof req === 'function') {
        const response = await req();
        if (response === 'granted') {
          gyroPlugin.start();
        } else {
          alert('Gyroscope sensor permission denied.');
        }
      } else {
        // Standard browsers usually just work when started
        gyroPlugin.start();
      }
    } catch (e) {
      console.warn('Gyroscope permission request not supported on this device/context.', e);
      // Try to start anyway
      gyroPlugin.start();
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      zIndex: 9999,
      backgroundColor: '#000',
      display: 'flex',
      flexDirection: 'column',
    }} className="animate-fade-in">
      
      {/* 360 Viewer Canvas Container */}
      <div ref={viewerContainerRef} style={{ width: '100%', height: '100%' }} />

      {/* Top Floating Action HUD */}
      <div style={{
        position: 'absolute',
        top: '20px',
        right: '20px',
        display: 'flex',
        gap: '12px',
        zIndex: 10000,
      }}>
        {/* Enable Gyroscope Button for Mobile Devices */}
        <button 
          onClick={requestGyro}
          className="btn-secondary"
          style={{
            background: 'rgba(18, 20, 30, 0.75)',
            border: '1px solid rgba(255,255,255,0.1)',
            backdropFilter: 'blur(8px)',
            padding: '8px 16px',
            borderRadius: '12px',
            fontSize: '0.85rem',
            fontWeight: '600',
          }}
          title="Enable Gyroscope Sensor"
        >
          <CompassIcon size={16} className="animate-pulse" style={{ color: 'var(--accent-cyan)' }} />
          <span>Calibrate Gyro</span>
        </button>

        {/* Close Button */}
        <button 
          onClick={onClose}
          className="btn-icon"
          style={{
            background: 'rgba(239, 68, 68, 0.2)',
            borderColor: 'rgba(239, 68, 68, 0.4)',
            color: '#ef4444',
            backdropFilter: 'blur(8px)',
            borderRadius: '12px',
            width: '40px',
            height: '40px',
          }}
        >
          <X size={20} />
        </button>
      </div>

      {/* Floating HUD Information Box */}
      <div style={{
        position: 'absolute',
        bottom: '80px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 10000,
        pointerEvents: 'none',
      }}>
        <div style={{
          background: 'rgba(10, 11, 16, 0.85)',
          border: '1px solid rgba(255,255,255,0.06)',
          backdropFilter: 'blur(16px)',
          padding: '12px 24px',
          borderRadius: '24px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
          textAlign: 'center',
          maxWidth: '80vw',
        }}>
          <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '1.1rem', marginBottom: '4px', color: '#fff' }}>
            {panoItem.title}
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {panoItem.description}
          </p>
        </div>
      </div>
    </div>
  );
}
