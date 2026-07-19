import { generatePano } from '../utils/canvasPano';

export interface PanoMarker {
  id: string;
  longitude: number; // yaw in radians (-PI to PI)
  latitude: number;  // pitch in radians (-PI/2 to PI/2)
  html?: string;
  tooltip?: string;
  image?: string;
  width?: number;
  height?: number;
}

export interface PanoramaItem {
  id: string;
  title: string;
  description: string;
  date: string;
  latitude: number;
  longitude: number;
  tags: string[];
  cameraModel: string;
  thumbnailUrl: string;
  panoramaBlob?: Blob;
  panoramaUrl?: string;
  markers?: PanoMarker[];
  isStatic?: boolean;
}

const DB_NAME = 'PanoVaultDB';
const DB_VERSION = 1;
const STORE_NAME = 'panoramas';

export function initDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
  });
}

export async function seedDatabaseIfEmpty(db: IDBDatabase): Promise<void> {
  const transaction = db.transaction(STORE_NAME, 'readonly');
  const store = transaction.objectStore(STORE_NAME);
  
  const countRequest = store.count();
  const count = await new Promise<number>((resolve, reject) => {
    countRequest.onsuccess = () => resolve(countRequest.result);
    countRequest.onerror = () => reject(countRequest.error);
  });

  if (count > 0) {
    return; // Already seeded
  }

  console.log('Seeding initial synthetic panoramas...');

  // Generate synthetic panoramas in parallel
  const [sunset, neon, cosmic] = await Promise.all([
    generatePano('sunset'),
    generatePano('neon'),
    generatePano('cosmic')
  ]);

  const seeds: PanoramaItem[] = [
    {
      id: 'seed-sunset',
      title: 'Sunset Mountains',
      description: 'A beautiful procedurally generated twilight landscape featuring layered silhouette mountains, starry skies, and a vibrant sunset glow.',
      date: '2026-06-28',
      latitude: 36.1627,
      longitude: -115.1182,
      tags: ['Nature', 'Landscape', 'Sunset'],
      cameraModel: 'Synthetic Canvas',
      thumbnailUrl: sunset.thumbnailUrl,
      panoramaBlob: sunset.blob,
      markers: [
        {
          id: 'm1',
          longitude: 0.4,
          latitude: 0.05,
          html: '<div style="background: rgba(18,20,30,0.85); padding: 6px 12px; border: 1px solid rgba(6,182,212,0.4); border-radius: 8px; color: #fff; font-size: 12px; font-weight: bold; backdrop-filter: blur(4px);">Distant Peaks</div>',
          tooltip: 'The majestic procedural mountains silhouette.'
        },
        {
          id: 'm2',
          longitude: -0.8,
          latitude: -0.15,
          html: '<div style="background: rgba(18,20,30,0.85); padding: 6px 12px; border: 1px solid rgba(168,85,247,0.4); border-radius: 8px; color: #fff; font-size: 12px; font-weight: bold; backdrop-filter: blur(4px);">Valley Lake</div>',
          tooltip: 'A procedurally calculated horizontal flatland.'
        }
      ]
    },
    {
      id: 'seed-neon',
      title: 'Neon Grid World',
      description: 'Retro-futuristic synthwave space displaying glowing horizon lines, perspective grids, and a massive wireframe sun.',
      date: '2026-06-28',
      latitude: 37.7749,
      longitude: -122.4194,
      tags: ['Futuristic', 'Neon', 'Abstract'],
      cameraModel: 'Synthetic Canvas',
      thumbnailUrl: neon.thumbnailUrl,
      panoramaBlob: neon.blob,
      markers: [
        {
          id: 'm3',
          longitude: 0.0,
          latitude: 0.08,
          html: '<div style="background: rgba(244,63,94,0.15); padding: 8px; border: 2px solid #f43f5e; border-radius: 50%; width: 24px; height: 24px; box-shadow: 0 0 15px #f43f5e; display:flex; align-items:center; justify-content:center; color:#fff; font-weight:bold;">★</div>',
          tooltip: 'The core of Neon Grid World.'
        }
      ]
    },
    {
      id: 'seed-cosmic',
      title: 'Cosmic Nebula',
      description: 'Deep space view highlighting gas giants, planetary rings, and colorful nebulae floating in a cosmic void.',
      date: '2026-06-28',
      latitude: 51.5074,
      longitude: -0.1278,
      tags: ['Space', 'Cosmic', 'Sci-Fi'],
      cameraModel: 'Synthetic Canvas',
      thumbnailUrl: cosmic.thumbnailUrl,
      panoramaBlob: cosmic.blob,
      markers: [
        {
          id: 'm4',
          longitude: 1.57,
          latitude: -0.05,
          html: '<div style="background: rgba(245,158,11,0.2); padding: 6px 12px; border: 1px solid #f59e0b; border-radius: 8px; color: #fff; font-size: 11px; backdrop-filter: blur(4px);">Ringed Gas Giant</div>',
          tooltip: 'A gas giant planet situated 1.57 radians east of center.'
        }
      ]
    }
  ];

  const writeTx = db.transaction(STORE_NAME, 'readwrite');
  const writeStore = writeTx.objectStore(STORE_NAME);

  for (const seed of seeds) {
    writeStore.put(seed);
  }

  return new Promise<void>((resolve, reject) => {
    writeTx.oncomplete = () => {
      console.log('Seeding completed successfully!');
      resolve();
    };
    writeTx.onerror = () => reject(writeTx.error);
  });
}

export async function getAllPanoramas(): Promise<PanoramaItem[]> {
  const db = await initDb();
  await seedDatabaseIfEmpty(db);

  let staticItems: PanoramaItem[] = [];
  try {
    const response = await fetch('/catalog.json');
    if (response.ok) {
      const catalog = await response.json();
      staticItems = catalog.map((item: any) => ({
        ...item,
        isStatic: true
      }));
    }
  } catch (err) {
    console.warn('Failed to load static catalog.json, defaulting to empty list.', err);
  }

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const localItems: PanoramaItem[] = request.result;
      resolve([...staticItems, ...localItems]);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function addPanorama(item: PanoramaItem): Promise<void> {
  const db = await initDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(item);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function deletePanorama(id: string): Promise<void> {
  const db = await initDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
