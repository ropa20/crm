import { MapContainer, TileLayer, Marker, Popup, GeoJSON } from "react-leaflet";
import L from "leaflet";
import React, { useEffect, useState } from "react";
import "leaflet/dist/leaflet.css";
import faTable from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

// Coordinates for selected states (example: Maharashtra, West Bengal, Uttar Pradesh)
const stateCoordinates: Record<string, [number, number]> = {
  MH: [19.7515, 75.7139], // Maharashtra
  WB: [22.9868, 87.855], // West Bengal
  UP: [28.2076, 78.9629], // Uttar Pradesh
};

const MapWithPins: React.FC = () => {
  const [indiaGeoJson, setIndiaGeoJson] = useState<any>(null);

  useEffect(() => {
    // Fetch GeoJSON data for India (or use your own file)
    fetch("/india.geojson") // Update the path if needed
      .then((response) => response.json())
      .then((data) => setIndiaGeoJson(data))
      .catch((error) => console.error("Error loading GeoJSON data:", error));
  }, []);

  return (
    <div className="col-span-12 rounded-sm bg-white px-7.5 py-6 shadow-default xl:col-span-7">
      <h4 className="mb-2 text-xl font-semibold text-black">
        Clients all over India
      </h4>
      <div className="h-[500px]">
        <MapContainer
          center={[20.5937, 78.9629]} // Center of India
          zoom={5}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />

          {/* Display GeoJSON map data for India */}
          {indiaGeoJson && <GeoJSON data={indiaGeoJson} />}

          {/* Mark selected states with pins */}
          {Object.entries(stateCoordinates).map(([state, coords]) => (
            <Marker position={coords} key={state} icon={customIcon}>
              <Popup>{state}</Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};

export default MapWithPins;
const customIcon = new L.Icon({
  iconUrl: "/pin.png", // Custom marker image URL
  iconSize: [15, 20],
  iconAnchor: [12, 25], // Adjust as needed
});
