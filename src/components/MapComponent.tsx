import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface Feature {
  id: string;
  type: 'polygon' | 'rectangle' | 'circle' | 'lineString';
  geometry: any;
  layer: L.Layer;
}

const MapComponent: React.FC = () => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [drawingMode, setDrawingMode] = useState<string | null>(null);
  const [maxShapes, setMaxShapes] = useState({
    polygon: 10,
    rectangle: 5,
    circle: 5,
    lineString: 10,
  });

  useEffect(() => {
    if (mapRef.current && !mapInstanceRef.current) {
      const map = L.map(mapRef.current).setView([51.505, -0.09], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      mapInstanceRef.current = map;

      // Add drawing controls
      const DrawControl = L.Control.extend({
        options: {
          position: 'topright'
        },
        onAdd: function (map: L.Map) {
          const div = L.DomUtil.create('div', 'draw-control');
          div.innerHTML = `
            <button id="draw-polygon">Polygon</button>
            <button id="draw-rectangle">Rectangle</button>
            <button id="draw-circle">Circle</button>
            <button id="draw-line">Line String</button>
            <button id="stop-drawing">Stop</button>
          `;
          return div;
        }
      });
      const drawControl = new DrawControl();
      drawControl.addTo(map);

      // Event listeners for drawing buttons
      document.getElementById('draw-polygon')?.addEventListener('click', () => setDrawingMode('polygon'));
      document.getElementById('draw-rectangle')?.addEventListener('click', () => setDrawingMode('rectangle'));
      document.getElementById('draw-circle')?.addEventListener('click', () => setDrawingMode('circle'));
      document.getElementById('draw-line')?.addEventListener('click', () => setDrawingMode('lineString'));
      document.getElementById('stop-drawing')?.addEventListener('click', () => setDrawingMode(null));

      // Handle map clicks for drawing
      map.on('click', (e: L.LeafletMouseEvent) => {
        if (drawingMode) {
          handleMapClick(e, drawingMode);
        }
      });
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const handleMapClick = (e: L.LeafletMouseEvent, mode: string) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const currentCount = features.filter(f => f.type === mode).length;
    if (currentCount >= maxShapes[mode as keyof typeof maxShapes]) {
      alert(`Maximum ${maxShapes[mode as keyof typeof maxShapes]} ${mode}s reached.`);
      return;
    }

    let newFeature: Feature | null = null;

    switch (mode) {
      case 'polygon':
        // For simplicity, create a simple triangle polygon
        const polygonCoords: L.LatLngTuple[] = [
          [e.latlng.lat, e.latlng.lng],
          [e.latlng.lat + 0.01, e.latlng.lng + 0.01],
          [e.latlng.lat - 0.01, e.latlng.lng + 0.01],
          [e.latlng.lat, e.latlng.lng],
        ];
        const polygon = L.polygon(polygonCoords).addTo(map);
        newFeature = {
          id: Date.now().toString(),
          type: 'polygon',
          geometry: { type: 'Polygon', coordinates: [polygonCoords.map(coord => [coord[1], coord[0]])] },
          layer: polygon,
        };
        break;
      case 'rectangle':
        const bounds = L.latLngBounds([e.latlng, [e.latlng.lat + 0.01, e.latlng.lng + 0.01]]);
        const rectangle = L.rectangle(bounds).addTo(map);
        newFeature = {
          id: Date.now().toString(),
          type: 'rectangle',
          geometry: { type: 'Polygon', coordinates: [[[bounds.getWest(), bounds.getSouth()], [bounds.getEast(), bounds.getSouth()], [bounds.getEast(), bounds.getNorth()], [bounds.getWest(), bounds.getNorth()], [bounds.getWest(), bounds.getSouth()]]] },
          layer: rectangle,
        };
        break;
      case 'circle':
        const circle = L.circle(e.latlng, { radius: 500 }).addTo(map);
        newFeature = {
          id: Date.now().toString(),
          type: 'circle',
          geometry: { type: 'Point', coordinates: [e.latlng.lng, e.latlng.lat] }, // Simplified, radius not in GeoJSON
          layer: circle,
        };
        break;
      case 'lineString':
        const lineCoords: L.LatLngTuple[] = [
          [e.latlng.lat, e.latlng.lng],
          [e.latlng.lat + 0.01, e.latlng.lng + 0.01],
        ];
        const line = L.polyline(lineCoords).addTo(map);
        newFeature = {
          id: Date.now().toString(),
          type: 'lineString',
          geometry: { type: 'LineString', coordinates: lineCoords.map(coord => [coord[1], coord[0]]) },
          layer: line,
        };
        break;
    }

    if (newFeature) {
      // For now, no overlap checking without Turf
      setFeatures(prev => [...prev, newFeature]);
    }
  };

  const exportGeoJSON = () => {
    const geojson = {
      type: 'FeatureCollection',
      features: features.map(f => ({
        type: 'Feature',
        properties: { type: f.type },
        geometry: f.geometry,
      })),
    };
    const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'drawn_features.geojson';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ height: '100vh', position: 'relative' }}>
      <div ref={mapRef} style={{ height: '100%', width: '100%' }} />
      <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 1000 }}>
        <button onClick={exportGeoJSON}>Export GeoJSON</button>
      </div>
      <div style={{ position: 'absolute', top: 50, left: 10, zIndex: 1000 }}>
        <h3>Max Shapes:</h3>
        <label>Polygon: <input type="number" value={maxShapes.polygon} onChange={(e) => setMaxShapes(prev => ({ ...prev, polygon: +e.target.value }))} /></label><br />
        <label>Rectangle: <input type="number" value={maxShapes.rectangle} onChange={(e) => setMaxShapes(prev => ({ ...prev, rectangle: +e.target.value }))} /></label><br />
        <label>Circle: <input type="number" value={maxShapes.circle} onChange={(e) => setMaxShapes(prev => ({ ...prev, circle: +e.target.value }))} /></label><br />
        <label>Line String: <input type="number" value={maxShapes.lineString} onChange={(e) => setMaxShapes(prev => ({ ...prev, lineString: +e.target.value }))} /></label>
      </div>
    </div>
  );
};

export default MapComponent;
