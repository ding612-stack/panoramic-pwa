import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { PanoramaItem } from '../db/panoDb';
import { Compass } from 'lucide-react';

interface MapViewProps {
  panoramas: PanoramaItem[];
  onViewPano: (item: PanoramaItem) => void;
  highlightItem: PanoramaItem | null;
  onClearHighlight: () => void;
}

export default function MapView({ panoramas, onViewPano, highlightItem, onClearHighlight }: MapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersGroupRef = useRef<L.FeatureGroup | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Initialize Leaflet map
    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      minZoom: 2,
    }).setView([20, 0], 2);

    mapInstanceRef.current = map;

    // Load CartoDB Voyager tile layer to match heritage aesthetics
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CartoDB</a>',
      subdomains: 'abcd',
      maxZoom: 20
    }).addTo(map);

    // Create feature group for markers to easily fit bounds
    const markersGroup = L.featureGroup().addTo(map);
    markersGroupRef.current = markersGroup;

    // Custom glowing marker icon
    const markerIcon = L.divIcon({
      html: `<div style="background-color: var(--accent-cyan); width: 14px; height: 14px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 10px var(--accent-cyan), 0 0 20px var(--accent-cyan);"></div>`,
      className: 'custom-map-marker',
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    });

    // Populate markers
    panoramas.forEach(item => {
      if (typeof item.latitude !== 'number' || typeof item.longitude !== 'number') return;

      const marker = L.marker([item.latitude, item.longitude], { icon: markerIcon });
      
      // Construct popup content dynamically to wire click events
      const popupEl = document.createElement('div');
      popupEl.style.width = '200px';
      popupEl.style.padding = '4px';
      popupEl.style.fontFamily = 'var(--font-body)';
      
      popupEl.innerHTML = `
        <div style="border-radius: 8px; overflow: hidden; margin-bottom: 8px; aspect-ratio: 2/1; background: #000;">
          <img src="${item.thumbnailUrl}" style="width: 100%; height: 100%; object-fit: cover;" />
        </div>
        <h4 style="font-size: 0.95rem; font-family: var(--font-title); font-weight: 600; margin-bottom: 2px; color: var(--text-primary);">
          ${item.title}
        </h4>
        <p style="font-size: 0.75rem; color: var(--text-secondary); margin-bottom: 8px; line-height: 1.3;">
          ${item.cameraModel} • ${item.date}
        </p>
        <button class="popup-view-btn" style="
          width: 100%;
          background: var(--gradient-accent);
          border: none;
          color: #fff;
          font-family: var(--font-title);
          font-weight: 600;
          font-size: 0.8rem;
          padding: 6px 12px;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
        ">
          👁 Immerse 360
        </button>
      `;

      // Wire up view button event
      const viewBtn = popupEl.querySelector('.popup-view-btn');
      if (viewBtn) {
        viewBtn.addEventListener('click', () => {
          onViewPano(item);
        });
      }

      marker.bindPopup(popupEl, {
        closeButton: false,
        maxWidth: 220,
      });

      marker.addTo(markersGroup);
    });

    // Fit map bounds to show all markers if they exist
    if (panoramas.length > 0 && !highlightItem) {
      try {
        map.fitBounds(markersGroup.getBounds(), { padding: [50, 50], maxZoom: 8 });
      } catch (e) {
        console.warn('Could not fit bounds on leaflet initialization', e);
      }
    }

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersGroupRef.current = null;
    };
  }, [panoramas]);

  // Handle zooming to highlight items (when user clicks "Locate on Map" from gallery)
  useEffect(() => {
    if (!highlightItem || !mapInstanceRef.current || !markersGroupRef.current) return;
    
    const map = mapInstanceRef.current;
    
    // Zoom and pan to coordinates
    map.setView([highlightItem.latitude, highlightItem.longitude], 12, {
      animate: true,
      duration: 1.2
    });

    // Find marker inside the group to trigger its popup
    markersGroupRef.current.eachLayer((layer: any) => {
      const latlng = layer.getLatLng();
      if (latlng.lat === highlightItem.latitude && latlng.lng === highlightItem.longitude) {
        // Open popup after panning completes
        setTimeout(() => {
          layer.openPopup();
        }, 800);
      }
    });

    // Cleanup highlight state
    return () => {
      onClearHighlight();
    };
  }, [highlightItem]);

  return (
    <div style={{
      width: '100%',
      height: '100%',
      position: 'relative',
      overflow: 'hidden'
    }} className="animate-fade-in">
      
      {/* Map Element */}
      <div 
        ref={mapContainerRef} 
        style={{ 
          width: '100%', 
          height: '100%',
          zIndex: 1,
        }} 
      />

      {/* Map floating banner overlay */}
      <div style={{
        position: 'absolute',
        top: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 10,
        pointerEvents: 'none',
      }}>
        <div style={{
          background: 'rgba(10, 11, 16, 0.75)',
          border: '1px solid rgba(255,255,255,0.06)',
          backdropFilter: 'blur(16px)',
          padding: '8px 18px',
          borderRadius: '20px',
          boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <Compass size={14} className="animate-spin" style={{ animationDuration: '6s', color: 'var(--accent-cyan)' }} />
          <span style={{ fontSize: '0.8rem', fontWeight: '500', color: 'var(--text-primary)', letterSpacing: '0.02em' }}>
            Interactive Geolocation Map
          </span>
        </div>
      </div>
    </div>
  );
}
