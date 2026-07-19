import { useState, useMemo } from 'react';
import { PanoramaItem, deletePanorama } from '../db/panoDb';
import { Search, Filter, Camera, Calendar, Eye, Trash2, Globe } from 'lucide-react';

interface GalleryViewProps {
  panoramas: PanoramaItem[];
  onViewPano: (item: PanoramaItem) => void;
  onViewOnMap: (item: PanoramaItem) => void;
  onRefresh: () => void;
  isAdmin: boolean;
}

export default function GalleryView({ panoramas, onViewPano, onViewOnMap, onRefresh, isAdmin }: GalleryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedCamera, setSelectedCamera] = useState<string | null>(null);

  // Extract all unique tags
  const allTags = useMemo(() => {
    const tags = new Set<string>();
    panoramas.forEach(p => p.tags.forEach(t => tags.add(t)));
    return Array.from(tags);
  }, [panoramas]);

  // Extract all unique cameras
  const allCameras = useMemo(() => {
    const cameras = new Set<string>();
    panoramas.forEach(p => {
      if (p.cameraModel) cameras.add(p.cameraModel);
    });
    return Array.from(cameras);
  }, [panoramas]);

  // Filtered panoramas list
  const filteredPanos = useMemo(() => {
    return panoramas.filter(p => {
      const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            p.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTag = selectedTag ? p.tags.includes(selectedTag) : true;
      const matchesCamera = selectedCamera ? p.cameraModel === selectedCamera : true;
      return matchesSearch && matchesTag && matchesCamera;
    });
  }, [panoramas, searchQuery, selectedTag, selectedCamera]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Stop trigger card view
    if (confirm('Are you sure you want to delete this panoramic photo? This will permanently remove it from your offline vault.')) {
      await deletePanorama(id);
      onRefresh();
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      width: '100%',
      padding: '24px',
      overflowY: 'auto',
    }} className="animate-slide-up">
      
      {/* Header section */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '24px',
        flexWrap: 'wrap',
        gap: '16px',
      }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontFamily: 'var(--font-title)', fontWeight: 800, background: 'var(--gradient-accent)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Panoramic Vault
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '4px' }}>
            Immerse yourself in {panoramas.length} panoramic memories stored locally on your device.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div 
        className="glass-panel"
        style={{
          padding: '16px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        {/* Top search & dropdown row */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '2fr 1fr 1fr',
          gap: '16px',
        }} className="search-filter-grid">
          
          {/* Search box */}
          <div style={{ position: 'relative' }}>
            <input 
              type="text" 
              placeholder="Search by title or description..."
              className="form-control"
              style={{ paddingLeft: '40px' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Search size={18} style={{
              position: 'absolute',
              left: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)'
            }} />
          </div>

          {/* Camera Filter */}
          <div style={{ position: 'relative' }}>
            <select
              className="form-control"
              value={selectedCamera || ''}
              onChange={(e) => setSelectedCamera(e.target.value || null)}
              style={{ appearance: 'none' }}
            >
              <option value="">All Cameras</option>
              {allCameras.map(cam => (
                <option key={cam} value={cam}>{cam}</option>
              ))}
            </select>
            <Camera size={16} style={{
              position: 'absolute',
              right: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
              pointerEvents: 'none'
            }} />
          </div>

          {/* Clear Filters Button */}
          {(searchQuery || selectedTag || selectedCamera) ? (
            <button 
              onClick={() => {
                setSearchQuery('');
                setSelectedTag(null);
                setSelectedCamera(null);
              }}
              className="btn-secondary"
              style={{ justifyContent: 'center' }}
            >
              Clear Filters
            </button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-muted)', fontSize: '0.85rem', gap: '6px' }}>
              <Filter size={14} />
              <span>Filtering active</span>
            </div>
          )}
        </div>

        {/* Tags horizontal list */}
        {allTags.length > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
            borderTop: '1px solid rgba(255,255,255,0.05)',
            paddingTop: '12px'
          }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600' }}>TAGS:</span>
            <button 
              onClick={() => setSelectedTag(null)}
              style={{
                background: !selectedTag ? 'rgba(6, 182, 212, 0.15)' : 'rgba(255,255,255,0.03)',
                color: !selectedTag ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                border: `1px solid ${!selectedTag ? 'rgba(6, 182, 212, 0.3)' : 'var(--border-glass)'}`,
                borderRadius: '20px',
                padding: '4px 12px',
                fontSize: '0.75rem',
                cursor: 'pointer',
                fontWeight: '500',
                transition: 'var(--transition-smooth)'
              }}
            >
              All
            </button>
            {allTags.map(tag => {
              const isSelected = selectedTag === tag;
              return (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(tag)}
                  style={{
                    background: isSelected ? 'rgba(6, 182, 212, 0.15)' : 'rgba(255,255,255,0.03)',
                    color: isSelected ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                    border: `1px solid ${isSelected ? 'rgba(6, 182, 212, 0.3)' : 'var(--border-glass)'}`,
                    borderRadius: '20px',
                    padding: '4px 12px',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    fontWeight: '500',
                    transition: 'var(--transition-smooth)'
                  }}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Grid count display */}
      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '16px' }}>
        <span>Showing {filteredPanos.length} of {panoramas.length} photos</span>
      </div>

      {/* Gallery Grid */}
      {filteredPanos.length === 0 ? (
        <div 
          className="glass-panel"
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '60px 40px',
            textAlign: 'center'
          }}
        >
          <Search size={48} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
          <h3 style={{ fontSize: '1.2rem', marginBottom: '8px' }}>No Panoramas Found</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', fontSize: '0.9rem' }}>
            Try adjusting your search filters or upload new equirectangular panoramas using the sidebar.
          </p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '24px',
          paddingBottom: '40px'
        }}>
          {filteredPanos.map(item => (
            <div 
              key={item.id} 
              className="glass-card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                cursor: 'pointer',
              }}
              onClick={() => onViewPano(item)}
            >
              {/* Thumbnail Container */}
              <div style={{
                width: '100%',
                aspectRatio: '2/1',
                position: 'relative',
                overflow: 'hidden',
                background: 'rgba(0,0,0,0.3)',
              }}>
                <img 
                  src={item.thumbnailUrl} 
                  alt={item.title}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    transition: 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                  className="gallery-card-img"
                />
                
                {/* Floating tags */}
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  left: '12px',
                  display: 'flex',
                  gap: '6px',
                  flexWrap: 'wrap',
                  pointerEvents: 'none'
                }}>
                  {item.tags.slice(0, 2).map((t, idx) => (
                    <span 
                      key={t} 
                      className={`badge ${idx === 0 ? 'badge-cyan' : 'badge-purple'}`}
                      style={{ backdropFilter: 'blur(4px)', textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}
                    >
                      {t}
                    </span>
                  ))}
                </div>

                {/* Hover overlay icons */}
                <div 
                  className="card-overlay"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    background: 'rgba(5, 5, 8, 0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '12px',
                    opacity: 0,
                    transition: 'var(--transition-smooth)',
                    backdropFilter: 'blur(2px)'
                  }}
                >
                  <div style={{
                    background: 'var(--gradient-accent)',
                    borderRadius: '50%',
                    width: '46px',
                    height: '46px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 15px rgba(6,182,212,0.5)'
                  }}>
                    <Eye size={22} style={{ color: '#fff' }} />
                  </div>
                </div>
              </div>

              {/* Card Meta Content */}
              <div style={{
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
              }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '6px', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.title}
                </h3>
                
                <p style={{
                  fontSize: '0.85rem',
                  color: 'var(--text-secondary)',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  height: '2.7em',
                  marginBottom: '12px',
                  lineHeight: '1.4'
                }}>
                  {item.description}
                </p>

                {/* Footer details row */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: 'auto',
                  borderTop: '1px solid rgba(255,255,255,0.05)',
                  paddingTop: '12px',
                  fontSize: '0.75rem',
                  color: 'var(--text-muted)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={12} />
                    <span>{item.date}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Camera size={12} />
                    <span>{item.cameraModel}</span>
                  </div>
                </div>

                {/* Button toolbar inside card */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '8px',
                  marginTop: '12px',
                }}>
                  {/* View on Map Button */}
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewOnMap(item);
                    }}
                    className="btn-icon"
                    style={{ width: '32px', height: '32px', borderRadius: '8px' }}
                    title="Locate on Map"
                  >
                    <Globe size={14} />
                  </button>

                  {/* Delete Button */}
                  {isAdmin && !item.isStatic && (
                    <button 
                      onClick={(e) => handleDelete(item.id, e)}
                      className="btn-icon"
                      style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(239,68,68,0.05)', borderColor: 'rgba(239,68,68,0.1)' }}
                      title="Delete Panorama"
                    >
                      <Trash2 size={14} style={{ color: 'var(--accent-red)' }} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Inject css styles for gallery overlay states */}
      <style>{`
        .glass-card:hover .gallery-card-img {
          transform: scale(1.05);
        }
        .glass-card:hover .card-overlay {
          opacity: 1 !important;
        }
        @media (max-width: 768px) {
          .search-filter-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
