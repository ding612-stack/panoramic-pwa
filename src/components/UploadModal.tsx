import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { X, Upload, MapPin } from 'lucide-react';
import { addPanorama, PanoramaItem } from '../db/panoDb';

interface UploadModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function UploadModal({ onClose, onSuccess }: UploadModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [cameraModel, setCameraModel] = useState('Insta360 X3');
  const [tagsInput, setTagsInput] = useState('');
  const [lat, setLat] = useState(37.7749); // default SF
  const [lng, setLng] = useState(-122.4194);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  // Initialize mini Leaflet map in modal for location selection
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Create Leaflet map instance
    const map = L.map(mapContainerRef.current, {
      zoomControl: false
    }).setView([lat, lng], 2);
    
    mapInstanceRef.current = map;

    // Add Voyager/heritage tiles from CartoDB
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; CartoDB'
    }).addTo(map);

    // Custom glowing SVG marker
    const glowMarkerIcon = L.divIcon({
      html: `<div style="background-color: var(--accent-cyan); width: 14px; height: 14px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 10px var(--accent-cyan);"></div>`,
      className: 'custom-map-pin',
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    });

    // Create marker
    const marker = L.marker([lat, lng], { icon: glowMarkerIcon, draggable: true }).addTo(map);
    markerRef.current = marker;

    // Event listener: update form when marker is dragged
    marker.on('dragend', () => {
      const position = marker.getLatLng();
      setLat(parseFloat(position.lat.toFixed(5)));
      setLng(parseFloat(position.lng.toFixed(5)));
    });

    // Event listener: move marker when map is clicked
    map.on('click', (e) => {
      const { lat: clickLat, lng: clickLng } = e.latlng;
      setLat(parseFloat(clickLat.toFixed(5)));
      setLng(parseFloat(clickLng.toFixed(5)));
      marker.setLatLng([clickLat, clickLng]);
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update marker position if manual input changes
  const handleCoordChange = (newLat: number, newLng: number) => {
    setLat(newLat);
    setLng(newLng);
    if (markerRef.current) {
      markerRef.current.setLatLng([newLat, newLng]);
    }
    if (mapInstanceRef.current) {
      mapInstanceRef.current.panTo([newLat, newLng]);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type.startsWith('image/')) {
        setFile(droppedFile);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);

    try {
      // 1. Process thumbnail on Canvas
      const thumbnailUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 400;
            canvas.height = 200;
            const ctx = canvas.getContext('2d')!;
            
            // Draw cropped 2:1 aspect ratio thumbnail
            ctx.drawImage(img, 0, 0, 400, 200);
            resolve(canvas.toDataURL('image/jpeg', 0.8));
          };
          img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
      });

      // 2. Format tags
      const tags = tagsInput
        .split(',')
        .map(t => t.trim())
        .filter(t => t.length > 0);

      if (tags.length === 0) {
        tags.push('Panoramic');
      }

      // 3. Create Panorama Item object
      const newItem: PanoramaItem = {
        id: Date.now().toString(),
        title: title || file.name.replace(/\.[^/.]+$/, ""), // Fallback to filename
        description: description || 'No description provided.',
        date,
        latitude: lat,
        longitude: lng,
        tags,
        cameraModel,
        thumbnailUrl,
        panoramaBlob: file,
        markers: [] // Blank list initially
      };

      // 4. Save to IndexedDB (keeps local copy)
      await addPanorama(newItem);

      // 5. If running locally, automatically publish to static catalog.json and public/panoramas/
      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        try {
          const imageBase64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              const result = reader.result as string;
              const base64 = result.split(',')[1];
              resolve(base64);
            };
            reader.onerror = (e) => reject(e);
            reader.readAsDataURL(file);
          });

          const res = await fetch('/api/publish', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: newItem.id,
              title: newItem.title,
              description: newItem.description,
              date: newItem.date,
              latitude: newItem.latitude,
              longitude: newItem.longitude,
              tags: newItem.tags,
              cameraModel: newItem.cameraModel,
              thumbnailUrl: newItem.thumbnailUrl,
              imageBase64
            })
          });

          if (!res.ok) {
            const errData = await res.json();
            throw new Error(errData.error || 'Server returned status ' + res.status);
          }
          console.log('Successfully auto-published to static catalog.json');
        } catch (apiErr) {
          console.error('Failed to auto-publish statically:', apiErr);
          alert('Saved locally to IndexedDB, but failed to auto-publish to static catalog files: ' + (apiErr as any).message);
        }
      }

      setLoading(false);
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      alert('Failed to upload panoramic image. Ensure it is a valid format.');
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      backgroundColor: 'rgba(5, 5, 8, 0.85)',
      backdropFilter: 'blur(10px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px',
    }} className="animate-fade-in">
      <div 
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '850px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-glass)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              background: 'rgba(6, 182, 212, 0.1)',
              color: 'var(--accent-cyan)',
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Upload size={18} />
            </div>
            <h2 style={{ fontSize: '1.25rem' }}>Import 360 Panorama</h2>
          </div>
          <button onClick={onClose} className="btn-icon" style={{ borderRadius: '50%', width: '32px', height: '32px' }}>
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '24px',
          padding: '24px',
          overflowY: 'auto',
        }} className="modal-form-grid">
          
          {/* Left Column: Metadata & File Drop */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* File Dropzone */}
            <div 
              style={{
                border: `2px dashed ${dragActive ? 'var(--accent-cyan)' : 'var(--border-glass)'}`,
                borderRadius: '12px',
                background: dragActive ? 'rgba(6, 182, 212, 0.05)' : 'rgba(0, 0, 0, 0.15)',
                padding: '24px',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'var(--transition-smooth)',
                position: 'relative',
                minHeight: '160px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => document.getElementById('file-upload-input')?.click()}
            >
              <input 
                id="file-upload-input"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              <Upload size={32} style={{ color: file ? 'var(--accent-emerald)' : 'var(--text-muted)', marginBottom: '8px' }} />
              {file ? (
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--accent-emerald)', fontSize: '0.9rem', wordBreak: 'break-all' }}>
                    {file.name}
                  </p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    {(file.size / (1024 * 1024)).toFixed(2)} MB • Click to change
                  </p>
                </div>
              ) : (
                <div>
                  <p style={{ fontSize: '0.9rem', fontWeight: '500' }}>
                    Drag & Drop your 360 photo
                  </p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Supports Equirectangular JPG/PNG
                  </p>
                </div>
              )}
            </div>

            {/* Title */}
            <div className="form-group">
              <label>Photo Title</label>
              <input 
                type="text"
                placeholder="e.g. Grand Canyon Overlook"
                className="form-control"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            {/* Description */}
            <div className="form-group">
              <label>Description</label>
              <textarea 
                placeholder="Write a brief memory or detail about this panoramic shot..."
                className="form-control"
                style={{ minHeight: '80px', resize: 'vertical' }}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            
            {/* Split field for Date & Camera */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label>Date Taken</label>
                <input 
                  type="date"
                  className="form-control"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Camera Model</label>
                <input 
                  type="text"
                  placeholder="e.g. Insta360 X3"
                  className="form-control"
                  value={cameraModel}
                  onChange={(e) => setCameraModel(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Location Picker Map */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <MapPin size={14} style={{ color: 'var(--accent-cyan)' }} />
                  <span>Select Location on Map</span>
                </label>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Drag marker or click map
                </span>
              </div>
              
              {/* Map Canvas */}
              <div 
                ref={mapContainerRef} 
                style={{ 
                  flex: 1, 
                  minHeight: '220px', 
                  borderRadius: '10px', 
                  border: '1px solid var(--border-glass)',
                  zIndex: 1,
                }} 
              />
            </div>

            {/* Manual coordinate values */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label>Latitude</label>
                <input 
                  type="number"
                  step="0.00001"
                  className="form-control"
                  value={lat}
                  onChange={(e) => handleCoordChange(parseFloat(e.target.value) || 0, lng)}
                />
              </div>
              <div className="form-group">
                <label>Longitude</label>
                <input 
                  type="number"
                  step="0.00001"
                  className="form-control"
                  value={lng}
                  onChange={(e) => handleCoordChange(lat, parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>

            {/* Tag input */}
            <div className="form-group">
              <label>Tags (comma separated)</label>
              <input 
                type="text"
                placeholder="Nature, Travel, Hiking, Interior"
                className="form-control"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
              />
            </div>
          </div>
        </form>

        {/* Footer actions */}
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: '12px',
          padding: '16px 24px',
          borderTop: '1px solid var(--border-glass)',
          background: 'rgba(0,0,0,0.1)',
        }}>
          <button type="button" onClick={onClose} className="btn-secondary" disabled={loading}>
            Cancel
          </button>
          <button 
            onClick={handleSubmit}
            className="btn-primary" 
            disabled={loading || !file}
            style={{ opacity: (loading || !file) ? 0.6 : 1, cursor: (loading || !file) ? 'not-allowed' : 'pointer' }}
          >
            {loading ? 'Processing...' : 'Add to Vault'}
          </button>
        </div>
      </div>

      {/* Inline styles for responsive layout on mobile */}
      <style>{`
        @media (max-width: 768px) {
          .modal-form-grid {
            grid-template-columns: 1fr !important;
            padding: 16px !important;
            gap: 16px !important;
          }
          .custom-map-pin {
            background-color: var(--accent-cyan);
          }
        }
      `}</style>
    </div>
  );
}
