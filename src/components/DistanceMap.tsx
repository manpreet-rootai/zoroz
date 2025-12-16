import React, { useEffect } from 'react'
import { MapContainer, TileLayer, Polyline, Circle, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

interface DistanceMapProps {
  userLat: number
  userLng: number
  officeLat?: number
  officeLng?: number
}

const FitBounds: React.FC<{ points: [number, number][] }> = ({ points }) => {
  const map = useMap()
  useEffect(() => {
    if (points.length >= 2) {
      const bounds = (window as any).L?.latLngBounds(points) || {
        extend: () => {},
      }
      if ((window as any).L?.latLngBounds) {
        map.fitBounds(bounds, { padding: [20, 20] })
      } else {
        map.setView(points[0], 13)
      }
    } else if (points.length === 1) {
      map.setView(points[0], 15)
    }
  }, [points, map])
  return null
}

export const DistanceMap: React.FC<DistanceMapProps> = ({ userLat, userLng, officeLat, officeLng }) => {
  const points: [number, number][] = officeLat !== undefined && officeLng !== undefined
    ? [ [officeLat, officeLng], [userLat, userLng] ]
    : [ [userLat, userLng] ]

  const center = points[0]

  return (
    <div style={{ height: 320 }} className="rounded-lg overflow-hidden border border-gray-200">
      <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {officeLat !== undefined && officeLng !== undefined && (
          <Polyline positions={[[officeLat, officeLng], [userLat, userLng]]} color="#2563eb" weight={4} opacity={0.8} />
        )}
        {officeLat !== undefined && officeLng !== undefined && (
          <Circle center={[officeLat, officeLng]} radius={40} pathOptions={{ color: '#16a34a', fillColor: '#16a34a' }} />
        )}
        <Circle center={[userLat, userLng]} radius={40} pathOptions={{ color: '#dc2626', fillColor: '#dc2626' }} />
        <FitBounds points={points} />
      </MapContainer>
    </div>
  )
}


