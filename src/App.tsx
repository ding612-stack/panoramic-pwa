import { useState, useEffect } from 'react';
import { getAllPanoramas, PanoramaItem } from './db/panoDb';
import GalleryView from './components/GalleryView';
import MapView from './components/MapView';
import PanoViewer from './components/PanoViewer';
import UploadModal from './components/UploadModal';
import LoginModal from './components/LoginModal';
import { Image, Map, Plus, Download, Wifi, WifiOff, RefreshCw, LogOut } from 'lucide-react';

export default function App() {
  const [view, setView] = useState<'gallery' | 'map'>('gallery');
  const [panoramas, setPanoramas] = useState<PanoramaItem[]>([]);
  const [activePano, setActivePano] = useState<PanoramaItem | null>(null);
  const [highlightPano, setHighlightPano] = useState<PanoramaItem | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  // Admin Mode state
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  
  // PWA installation prompt event state
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  // Load photos from IndexedDB and Static Catalog
  const fetchPanoramas = async () => {
    setLoading(true);
    try {
      const items = await getAllPanoramas();
      // Sort newest first (using id string)
      items.sort((a, b) => parseInt(b.id) - parseInt(a.id));
      setPanoramas(items);
    } catch (err) {
      console.error('Failed to load database:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPanoramas();

    // Check admin mode from URL query parameters and sessionStorage
    const params = new URLSearchParams(window.location.search);
    const hasAdminParam = params.get('admin') === 'true';
    const isAuthenticated = sessionStorage.getItem('pano_admin_authenticated') === 'true';

    if (hasAdminParam) {
      if (isAuthenticated) {
        setIsAdmin(true);
      } else {
        setShowLogin(true);
      }
    }

    // Online/Offline status listeners
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Capture PWA installation prompt
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleLogout = () => {
    sessionStorage.removeItem('pano_admin_authenticated');
    setIsAdmin(false);
    // Cleanly remove ?admin=true from URL
    const url = new URL(window.location.href);
    url.searchParams.delete('admin');
    window.history.replaceState({}, '', url.toString());
  };

  const handleLoginCancel = () => {
    setShowLogin(false);
    // Cleanly remove ?admin=true from URL
    const url = new URL(window.location.href);
    url.searchParams.delete('admin');
    window.history.replaceState({}, '', url.toString());
  };

  const handleLoginSuccess = () => {
    setIsAdmin(true);
    setShowLogin(false);
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`PWA Installation outcome: ${outcome}`);
    
    setDeferredPrompt(null);
  };

  const handleLocateOnMap = (item: PanoramaItem) => {
    setHighlightPano(item);
    setView('map');
  };



  return (
    <div style={{
      display: 'flex',
      width: '100%',
      height: '100%',
      overflow: 'hidden',
    }} className="app-container">
      
      {/* Sidebar Navigation (Desktop) / Sticky Bottom Bar (Mobile) */}
      <nav 
        className="glass-panel"
        style={{
          width: '240px',
          height: 'calc(100% - 32px)',
          margin: '16px',
          display: 'flex',
          flexDirection: 'column',
          padding: '24px 16px',
          zIndex: 100,
          border: '1px solid var(--border-glass)',
        }}
      >
        {/* Brand Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '32px',
          paddingLeft: '8px'
        }} className="nav-brand">
          <div style={{
            background: 'var(--gradient-accent)',
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            boxShadow: '0 0 15px rgba(183, 157, 78, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: '800',
            fontSize: '1.2rem',
            fontFamily: 'var(--font-title)'
          }}>
            P
          </div>
          <span style={{ fontFamily: 'var(--font-title)', fontWeight: '700', fontSize: '1.15rem', letterSpacing: '-0.02em' }}>
            PanoVault
          </span>
        </div>

        {/* Navigation Items */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }} className="nav-menu">
          <button 
            onClick={() => setView('gallery')}
            className={`nav-menu-btn ${view === 'gallery' ? 'active' : ''}`}
          >
            <Image size={18} />
            <span>Gallery Vault</span>
          </button>

          <button 
            onClick={() => setView('map')}
            className={`nav-menu-btn ${view === 'map' ? 'active' : ''}`}
          >
            <Map size={18} />
            <span>Map Explorer</span>
          </button>

          {/* Import & Logout Buttons (Admin Only) */}
          {isAdmin && (
            <>
              <button 
                onClick={() => setShowUpload(true)}
                className="btn-primary"
                style={{
                  marginTop: '16px',
                  justifyContent: 'center',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  fontSize: '0.95rem'
                }}
              >
                <Plus size={18} />
                <span>Import Photo</span>
              </button>
              
              <button 
                onClick={handleLogout}
                className="btn-secondary"
                style={{
                  marginTop: '8px',
                  justifyContent: 'center',
                  padding: '10px 16px',
                  borderRadius: '10px',
                  fontSize: '0.95rem',
                  borderColor: 'rgba(239, 68, 68, 0.15)',
                  color: 'var(--accent-red)',
                  background: 'rgba(239, 68, 68, 0.05)',
                }}
              >
                <LogOut size={16} />
                <span>Logout Admin</span>
              </button>
            </>
          )}
        </div>

        {/* Footer Utilities (PWA install status + online status) */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          borderTop: '1px solid var(--border-glass)',
          paddingTop: '16px',
        }} className="nav-footer">


          {/* PWA Install Button */}
          {deferredPrompt && (
            <button 
              onClick={handleInstallClick}
              className="btn-secondary"
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '10px',
                borderColor: 'var(--accent-purple)',
                color: 'var(--accent-purple)',
                background: 'rgba(78, 44, 39, 0.05)',
                fontSize: '0.85rem'
              }}
            >
              <Download size={14} />
              <span>Install PWA</span>
            </button>
          )}

          {/* Online/Offline Badge */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.75rem',
            color: isOnline ? 'var(--accent-emerald)' : 'var(--accent-red)',
            paddingLeft: '8px',
            fontWeight: '600'
          }}>
            {isOnline ? (
              <>
                <Wifi size={14} />
                <span>ONLINE VAULT</span>
              </>
            ) : (
              <>
                <WifiOff size={14} />
                <span>OFFLINE LOCAL MODE</span>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Main content display section */}
      <main className="main-content">
        {loading ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
            <RefreshCw size={36} className="animate-spin" style={{ color: 'var(--accent-cyan)' }} />
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontFamily: 'var(--font-title)' }}>
              Loading panoramic library...
            </p>
          </div>
        ) : view === 'gallery' ? (
          <GalleryView 
            panoramas={panoramas}
            onViewPano={setActivePano}
            onViewOnMap={handleLocateOnMap}
            onRefresh={fetchPanoramas}
            isAdmin={isAdmin}
          />
        ) : (
          <MapView 
            panoramas={panoramas}
            onViewPano={setActivePano}
            highlightItem={highlightPano}
            onClearHighlight={() => setHighlightPano(null)}
          />
        )}
      </main>

      {/* 360 Fullscreen Immersive Viewer Overlay */}
      {activePano && (
        <PanoViewer 
          panoItem={activePano}
          onClose={() => setActivePano(null)}
        />
      )}

      {/* Upload/Import Modal */}
      {showUpload && (
        <UploadModal 
          onClose={() => setShowUpload(false)}
          onSuccess={fetchPanoramas}
        />
      )}

      {/* Login Modal */}
      {showLogin && (
        <LoginModal 
          onSuccess={handleLoginSuccess}
          onCancel={handleLoginCancel}
        />
      )}

      {/* Sidebar Layout Transforms on mobile */}
      <style>{`
        @media (max-width: 768px) {
          .app-container {
            flex-direction: column-reverse !important;
          }
          nav {
            width: calc(100% - 24px) !important;
            height: 64px !important;
            margin: 12px !important;
            flex-direction: row !important;
            padding: 8px 16px !important;
            align-items: center !important;
            justify-content: space-between !important;
            border-radius: 16px !important;
          }
          .nav-brand, .nav-footer {
            display: none !important;
          }
          .nav-menu {
            flex-direction: row !important;
            flex: 1 !important;
            justify-content: space-around !important;
            align-items: center !important;
            gap: 4px !important;
          }
          .main-content {
            height: calc(100% - 88px) !important;
          }
        }
      `}</style>
    </div>
  );
}
