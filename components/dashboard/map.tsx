'use client'

import { useEffect, useRef, useState } from 'react'

// Local cache for common cities to ensure instant load & resilience
const CITY_COORDS: Record<string, [number, number]> = {
  hamburg: [53.5511, 9.9937],
  munich: [48.1351, 11.582],
  berlin: [52.52, 13.405],
  frankfurt: [50.1109, 8.6821],
  cologne: [50.9375, 6.9603],
  stuttgart: [48.7758, 9.1829],
  dusseldorf: [51.2277, 6.7735],
  dortmund: [51.5136, 7.4653],
  essen: [51.4556, 7.0116],
  bremen: [53.0793, 8.8017],
  paris: [48.8566, 2.3522],
  london: [51.5074, -0.1278],
  amsterdam: [52.3676, 4.9041],
  brussels: [50.8503, 4.3517],
}

interface MapProps {
  trips: any[]
  apiKey: string
}

export function TransitMap({ trips, apiKey }: MapProps) {
  const mapRef = useRef<any>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const [leafletLoaded, setLeafletLoaded] = useState(false)
  const [routes, setRoutes] = useState<Record<string, [number, number][]>>({})
  const [animProgress, setAnimProgress] = useState<Record<string, number>>({})

  // Leaflet markers and lines stored in refs so we can update them without re-initializing the map
  const layersRef = useRef<Record<string, {
    line?: any
    sourceMarker?: any
    destMarker?: any
    movingMarker?: any
  }>>({})

  // 1. Dynamically load Leaflet assets from CDN (SSR safe)
  useEffect(() => {
    if (typeof window === 'undefined') return

    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link')
      link.id = 'leaflet-css'
      link.rel = 'stylesheet'
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      document.head.appendChild(link)
    }

    if ((window as any).L) {
      setLeafletLoaded(true)
    } else {
      const script = document.createElement('script')
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
      script.async = true
      script.onload = () => setLeafletLoaded(true)
      document.body.appendChild(script)
    }
  }, [])

  // 2. Initialize Leaflet Map
  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current || mapRef.current) return

    const L = (window as any).L
    const map = L.map(mapContainerRef.current, {
      center: [51.1657, 10.4515], // Central Germany
      zoom: 6,
      zoomControl: false,
    })

    // Custom Glowing Dark Matter Tiles from Geoapify
    const tileUrl = `https://maps.geoapify.com/v1/tile/dark-matter/{z}/{x}/{y}.png?apiKey=${apiKey}`
    L.tileLayer(tileUrl, {
      attribution: 'Powered by Geoapify &copy; OpenStreetMap contributors',
      maxZoom: 20,
    }).addTo(map)

    L.control.zoom({ position: 'bottomright' }).addTo(map)
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [leafletLoaded, apiKey])

  // 3. Resolve Coordinates & Routes for each trip
  useEffect(() => {
    if (!leafletLoaded) return

    async function resolveTrips() {
      const newRoutes: Record<string, [number, number][]> = { ...routes }
      let updated = false

      for (const t of trips) {
        if (newRoutes[t.id]) continue // already resolved

        const srcCoords = await getCoordinates(t.source)
        const destCoords = await getCoordinates(t.destination)

        if (srcCoords && destCoords) {
          // Fetch route from Geoapify, or fall back to linear route
          const route = await fetchRoute(srcCoords, destCoords)
          newRoutes[t.id] = route
          updated = true
        }
      }

      if (updated) {
        setRoutes(newRoutes)
      }
    }

    async function getCoordinates(city: string): Promise<[number, number] | null> {
      const clean = city.trim().toLowerCase()
      if (CITY_COORDS[clean]) return CITY_COORDS[clean]

      // Geoapify Geocoding search fallback
      try {
        const res = await fetch(
          `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(city)}&apiKey=${apiKey}`
        )
        const data = await res.json()
        if (data.features && data.features.length > 0) {
          const coord = data.features[0].geometry.coordinates
          return [coord[1], coord[0]] // [lat, lng]
        }
      } catch (err) {
        console.error('Geocoding failed for', city, err)
      }
      return null
    }

    async function fetchRoute(src: [number, number], dst: [number, number]): Promise<[number, number][]> {
      // Geoapify Routing API
      try {
        const res = await fetch(
          `https://api.geoapify.com/v1/routing?waypoints=${src[0]},${src[1]}|${dst[0]},${dst[1]}&mode=drive&apiKey=${apiKey}`
        )
        const data = await res.json()
        if (data.features && data.features.length > 0) {
          const coords = data.features[0].geometry.coordinates[0]
          return coords.map((c: [number, number]) => [c[1], c[0]]) // [lat, lng]
        }
      } catch (err) {
        console.error('Geoapify Routing failed, using linear interpolation fallback.', err)
      }

      // Linear route interpolation fallback
      const points: [number, number][] = []
      const steps = 60
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const lat = src[0] + (dst[0] - src[0]) * t
        const lng = src[1] + (dst[1] - src[1]) * t
        points.push([lat, lng])
      }
      return points
    }

    resolveTrips()
  }, [trips, leafletLoaded, apiKey])

  // 4. Transit animation controller
  useEffect(() => {
    const activeDispatchedTrips = trips.filter((t) => t.status === 'Dispatched')

    if (activeDispatchedTrips.length === 0) return

    const interval = setInterval(() => {
      setAnimProgress((prev) => {
        const next = { ...prev }
        activeDispatchedTrips.forEach((t) => {
          const route = routes[t.id]
          if (!route) return

          const current = prev[t.id] ?? 0
          if (current >= route.length - 1) {
            next[t.id] = 0 // continuous loop
          } else {
            next[t.id] = current + 1
          }
        })
        return next
      })
    }, 120) // controls velocity of package markers

    return () => clearInterval(interval)
  }, [trips, routes])

  // 5. Draw and update Leaflet Layers (markers & polylines)
  useEffect(() => {
    if (!leafletLoaded || !mapRef.current) return

    const L = (window as any).L
    const map = mapRef.current
    const currentTripIds = new Set(trips.map((t) => t.id))

    // Cleanup layers for deleted trips
    Object.keys(layersRef.current).forEach((id) => {
      if (!currentTripIds.has(id)) {
        const layers = layersRef.current[id]
        if (layers.line) map.removeLayer(layers.line)
        if (layers.sourceMarker) map.removeLayer(layers.sourceMarker)
        if (layers.destMarker) map.removeLayer(layers.destMarker)
        if (layers.movingMarker) map.removeLayer(layers.movingMarker)
        delete layersRef.current[id]
      }
    })

    // Custom CSS Icons to match HUD styling
    const sourceIcon = L.divIcon({
      className: 'custom-map-icon',
      html: `<div class="size-2 bg-muted-foreground border border-border rounded-full shadow-lg"></div>`,
      iconSize: [8, 8],
      iconAnchor: [4, 4],
    })

    const destIcon = L.divIcon({
      className: 'custom-map-icon',
      html: `<div class="size-3 bg-card border-2 border-primary rounded-full shadow-lg flex items-center justify-center">
              <span class="size-1 bg-primary rounded-full"></span>
             </div>`,
      iconSize: [12, 12],
      iconAnchor: [6, 6],
    })

    const packageIcon = L.divIcon({
      className: 'custom-moving-icon',
      html: `<div class="relative flex items-center justify-center">
              <span class="animate-ping absolute inline-flex h-4.5 w-4.5 rounded-full bg-primary opacity-60"></span>
              <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary border border-primary-foreground shadow-[0_0_8px_oklch(0.55_0.22_28)]"></span>
             </div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    })

    trips.forEach((t) => {
      const route = routes[t.id]
      if (!route || route.length === 0) return

      const start = route[0]
      const end = route[route.length - 1]
      let layers = layersRef.current[t.id]

      if (!layers) {
        layers = {}
        layersRef.current[t.id] = layers
      }

      // Draw route Polyline
      let lineColor = '#454545' // Draft
      let lineDash: string | null = '5, 8'
      if (t.status === 'Dispatched') {
        lineColor = '#4a2525'
        lineDash = '2, 6'
      } else if (t.status === 'Completed') {
        lineColor = '#3a543e'
        lineDash = null
      }

      if (layers.line) {
        layers.line.setLatLngs(route)
        layers.line.setStyle({ color: lineColor, dashArray: lineDash })
      } else {
        layers.line = L.polyline(route, {
          color: lineColor,
          weight: 2,
          dashArray: lineDash,
          opacity: 0.85,
        }).addTo(map)
      }

      // Source Marker
      if (!layers.sourceMarker) {
        layers.sourceMarker = L.marker(start, { icon: sourceIcon }).addTo(map)
        layers.sourceMarker.bindTooltip(`${t.source} (Start)`, {
          className: 'font-mono text-[9px] bg-background border-border text-muted-foreground p-1 rounded-sm uppercase tracking-wider',
        })
      } else {
        layers.sourceMarker.setLatLng(start)
      }

      // Destination Marker
      if (!layers.destMarker) {
        layers.destMarker = L.marker(end, { icon: destIcon }).addTo(map)
        layers.destMarker.bindTooltip(`${t.destination} (End)`, {
          className: 'font-mono text-[9px] bg-background border-border text-foreground p-1 rounded-sm uppercase tracking-wider',
        })
      } else {
        layers.destMarker.setLatLng(end)
      }

      // Moving Parcel Marker (Dispatched only)
      if (t.status === 'Dispatched') {
        const progressIdx = animProgress[t.id] ?? 0
        const currentCoord = route[progressIdx] || start

        if (layers.movingMarker) {
          layers.movingMarker.setLatLng(currentCoord)
        } else {
          layers.movingMarker = L.marker(currentCoord, { icon: packageIcon }).addTo(map)
          layers.movingMarker.bindTooltip(`TRANSIT: ${t.vehicle?.registration_number || 'TRP'}`, {
            className: 'font-mono text-[9px] bg-primary border-primary text-primary-foreground p-1 rounded-sm uppercase tracking-widest font-bold',
            direction: 'top',
            offset: [0, -8],
          })
        }
      } else {
        if (layers.movingMarker) {
          map.removeLayer(layers.movingMarker)
          layers.movingMarker = undefined
        }
      }
    })
  }, [trips, routes, animProgress, leafletLoaded])

  return (
    <div className="relative border border-border/40 bg-card overflow-hidden h-[360px] md:h-[400px] w-full shadow-inner flex flex-col">
      <div ref={mapContainerRef} className="flex-1 w-full h-full bg-background" />

      {/* Map legend hud */}
      <div className="absolute top-4 left-4 z-100 bg-background/90 backdrop-blur-md border border-border/50 px-3 py-2 text-[8px] font-mono tracking-widest text-muted-foreground flex flex-col gap-1.5 uppercase shadow-md pointer-events-none">
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 bg-muted rounded-full" />
          Draft: Planned Path
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 bg-primary animate-pulse rounded-full" />
          Dispatched: Package in Transit
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 bg-success rounded-full" />
          Completed: Delivered
        </span>
      </div>
    </div>
  )
}
