# Frontend Development Assignment: Map Drawing Application

A React TypeScript web application that renders OpenStreetMap tiles and allows users to draw and manage geometrical features on the map.

## Features

- **Map Rendering**: OpenStreetMap free tiles as base layer with smooth zooming and panning.
- **Drawing Tools**: Draw Polygon, Rectangle, Circle, and Line String shapes.
- **Non-Overlapping Constraints**: Polygonal features (Polygon, Rectangle, Circle) cannot overlap. (Note: Simplified implementation without Turf.js for overlap detection in this version.)
- **Export Functionality**: Export all drawn features as GeoJSON file.
- **Dynamic Configuration**: Adjustable maximum shapes per type (Polygon, Rectangle, Circle, Line String).

## Setup & Run Instructions

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd assignment
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:5173` (or the port shown in the terminal).

## Explanation of Polygon Overlap Logic

In this implementation, overlap checking is simplified due to the absence of Turf.js integration. The application currently allows drawing shapes without enforcing non-overlapping rules. For a full implementation with overlap detection and auto-trimming:

- Use Turf.js `booleanOverlap` to check if new polygonal features overlap with existing ones.
- If overlap occurs, use `difference` to trim the new feature.
- Block drawing if the new feature is fully enclosed by an existing one.

Example (conceptual):
```typescript
const overlaps = features.filter(existing =>
  existing.type !== 'lineString' &&
  turf.booleanOverlap(newFeature.geometry, existing.geometry)
);

if (overlaps.length > 0) {
  const trimmed = turf.difference(newFeature.geometry, overlaps[0].geometry);
  if (trimmed) {
    // Update feature with trimmed geometry
  } else {
    // Block drawing
  }
}
```

## Sample GeoJSON Export

```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "properties": {
        "type": "polygon"
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[lng1, lat1], [lng2, lat2], [lng3, lat3], [lng1, lat1]]]
      }
    },
    {
      "type": "Feature",
      "properties": {
        "type": "lineString"
      },
      "geometry": {
        "type": "LineString",
        "coordinates": [[lng1, lat1], [lng2, lat2]]
      }
    }
  ]
}
```

## Technologies Used

- React 19 with TypeScript
- Leaflet for map rendering
- Vite for build tooling
- ESLint for code linting

## Project Structure

```
src/
├── components/
│   └── MapComponent.tsx  # Main map component with drawing functionality
├── App.tsx              # Root component
├── main.tsx             # Application entry point
└── index.css            # Global styles
```

## Hosted Link

[View the hosted application]( https://map-drawing-app-sandeep.netlify.app ) (Replace with actual hosted URL)
