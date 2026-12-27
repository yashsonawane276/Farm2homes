/**
 * ============================================================================
 * SECTION: GOOGLE MAPS INTEGRATION (PINS & LIVE ROUTES)
 * FILE:    src/components/maps/FarmMap.tsx
 * PURPOSE: Shared FarmMapsProvider, interactive partner farm map (AdvancedMarker + InfoWindow), and live delivery route map (Routes API).
 * API/ENV: VITE_GOOGLE_MAPS_API_KEY (client-side env key) | @vis.gl/react-google-maps (marker & routes libraries)
 * EDIT:    Update farm/hub GPS coordinates in `FARM_COORDS` / `HUB_AND_DROP_BY_PIN` here. Keep the shared provider mounted once in App.tsx.
 * ============================================================================
 */
// Source: Adapted from Google Maps Platform Code Assist React patterns (@vis.gl/react-google-maps)
import { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { BadgeCheck, MapPin, Navigation, Route as RouteIcon } from 'lucide-react';
import type { Farmer, Order, RegionCode } from '../../types';

/**
 * ============================================================================
 * API KEY SECTION: Google Maps Platform (Client-side)
 * Reads VITE_GOOGLE_MAPS_API_KEY from .env / Settings > Secrets.
 * Restrict this key by HTTP referrer in Google Cloud Console before public deploy.
 * ============================================================================
 */
const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';
const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];
const MAPS_LIBRARIES: Array<'marker' | 'routes'> = ['marker', 'routes'];

export function FarmMapsProvider({
  regionCode = 'IN',
  children,
}: {
  regionCode?: RegionCode;
  children: React.ReactNode;
}) {
  if (!MAPS_API_KEY) return <>{children}</>;
  const locale = getRegionLanguage(regionCode);
  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      libraries={MAPS_LIBRARIES}
      language={locale.language}
      region={locale.region}
    >
      {children}
    </APIProvider>
  );
}

export interface LatLngPoint {
  lat: number;
  lng: number;
  label?: string;
}

// Synthetic app fixture coordinates for Fam2Home's seeded partner farms & hubs
export const FARM_COORDS: Record<string, LatLngPoint> = {
  f1: { lat: 19.9975, lng: 73.7898, label: 'Sahyadri Roots Farm · Nashik' },
  f2: { lat: 16.9902, lng: 73.312, label: 'Devgarh Orchard Collective · Ratnagiri' },
  f3: { lat: 22.5645, lng: 72.9289, label: 'Narmada Pasture Dairy · Anand' },
  f4: { lat: 11.6854, lng: 76.132, label: 'Kaveri Spice & Herb Co. · Wayanad' },
  f5: { lat: 22.7196, lng: 75.8577, label: 'Satpura Millet Homestead · Indore' },
};

export const HUB_AND_DROP_BY_PIN: Record<
  string,
  { hub: LatLngPoint; drop: LatLngPoint; riderMid: LatLngPoint }
> = {
  '400001': {
    hub: { lat: 19.0596, lng: 72.8295, label: 'Fam2Home Bandra Fresh Hub' },
    riderMid: { lat: 19.0185, lng: 72.8286, label: 'Delivery Partner En Route' },
    drop: { lat: 18.9322, lng: 72.8264, label: 'Customer Doorstep · Mumbai Fort' },
  },
  '411004': {
    hub: { lat: 18.5362, lng: 73.8297, label: 'Fam2Home Deccan Hub' },
    riderMid: { lat: 18.5245, lng: 73.8415, label: 'Delivery Partner En Route' },
    drop: { lat: 18.5167, lng: 73.8563, label: 'Customer Doorstep · Pune Deccan' },
  },
  '560038': {
    hub: { lat: 12.9784, lng: 77.6408, label: 'Fam2Home Indiranagar Hub' },
    riderMid: { lat: 12.9716, lng: 77.6301, label: 'Delivery Partner En Route' },
    drop: { lat: 12.9611, lng: 77.6245, label: 'Customer Doorstep · Bengaluru' },
  },
  '110003': {
    hub: { lat: 28.5921, lng: 77.2195, label: 'Fam2Home Jor Bagh Hub' },
    riderMid: { lat: 28.5872, lng: 77.2248, label: 'Delivery Partner En Route' },
    drop: { lat: 28.5818, lng: 77.2289, label: 'Customer Doorstep · New Delhi' },
  },
  '422001': {
    hub: { lat: 20.0059, lng: 73.7897, label: 'Fam2Home Nashik Hub' },
    riderMid: { lat: 19.9998, lng: 73.7791, label: 'Delivery Partner En Route' },
    drop: { lat: 19.9905, lng: 73.7675, label: 'Customer Doorstep · College Rd' },
  },
};

export function getOrderRouteCoords(order: Order) {
  const match = HUB_AND_DROP_BY_PIN[order.address.pinCode] ?? HUB_AND_DROP_BY_PIN['400001'];
  return {
    origin: match.hub,
    destination: {
      lat: match.drop.lat,
      lng: match.drop.lng,
      label: `${order.address.line1}, ${order.address.city}`,
    },
    rider:
      order.status === 'delivered'
        ? match.drop
        : order.status === 'out_for_delivery'
          ? match.riderMid
          : match.hub,
  };
}

function getRegionLanguage(regionCode: RegionCode): { language: string; region: string } {
  if (regionCode === 'US') return { language: 'en', region: 'US' };
  if (regionCode === 'EU') return { language: 'en', region: 'GB' };
  return { language: 'en', region: 'IN' };
}

function isQuotaError(err: unknown): boolean {
  const text = String(err ?? '').toUpperCase();
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('OVERQUOTA') ||
    text.includes('QUOTA') ||
    text.includes('429')
  );
}

interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
  fallback: boolean;
}

interface PolylineHandle {
  setMap: (map: unknown) => void;
  getMap: () => unknown;
  setOptions: (opts: Record<string, unknown>) => void;
}

interface ComputedRoute {
  createPolylines?: () => PolylineHandle[];
  viewport?: unknown;
  distanceMeters?: number;
  durationMillis?: number;
}

interface RoutesLibraryLike {
  Route?: {
    computeRoutes?: (req: Record<string, unknown>) => Promise<{ routes?: ComputedRoute[] }>;
  };
}

interface GoogleMapsNamespace {
  maps?: {
    Polyline?: new (opts: Record<string, unknown>) => PolylineHandle;
    LatLngBounds?: new () => { extend: (pt: { lat: number; lng: number }) => void };
  };
}

function getGoogleMaps(): GoogleMapsNamespace['maps'] {
  return (window as unknown as { google?: GoogleMapsNamespace }).google?.maps;
}

function serializePoint(pt: LatLngPoint): string {
  return `${pt.lat.toFixed(5)},${pt.lng.toFixed(5)}`;
}

function RoutePolylineLayer({
  origin,
  destination,
  waypoints,
  onSummary,
}: {
  origin: LatLngPoint;
  destination: LatLngPoint;
  waypoints?: LatLngPoint[];
  onSummary: (summary: RouteSummary | null, notice: string | null) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes') as unknown as RoutesLibraryLike | null;

  const polylinesRef = useRef<PolylineHandle[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: Promise<{ routes?: ComputedRoute[] }> } | null>(null);
  const onSummaryRef = useRef(onSummary);
  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const waypointsRef = useRef(waypoints);

  useEffect(() => {
    onSummaryRef.current = onSummary;
    originRef.current = origin;
    destinationRef.current = destination;
    waypointsRef.current = waypoints;
  });

  const originKey = serializePoint(origin);
  const destinationKey = serializePoint(destination);
  const waypointsKey = (waypoints ?? []).map(serializePoint).join('|');

  useEffect(() => {
    if (!map) return;

    const requestKey = `${originKey}->${waypointsKey}->${destinationKey}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    const drawDirectFallback = (notice: string) => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      const gmaps = getGoogleMaps();
      const pathPts = [
        { lat: originRef.current.lat, lng: originRef.current.lng },
        ...(waypointsRef.current ?? []).map((w) => ({ lat: w.lat, lng: w.lng })),
        { lat: destinationRef.current.lat, lng: destinationRef.current.lng },
      ];
      if (gmaps?.Polyline) {
        const fallbackLine = new gmaps.Polyline({
          path: pathPts,
          geodesic: true,
          strokeColor: '#2E7D32',
          strokeOpacity: 0.85,
          strokeWeight: 4,
          icons: [
            {
              icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 3 },
              offset: '0',
              repeat: '14px',
            },
          ],
        });
        fallbackLine.setMap(map);
        polylinesRef.current = [fallbackLine];
      }

      if (gmaps?.LatLngBounds) {
        const bounds = new gmaps.LatLngBounds();
        pathPts.forEach((pt) => bounds.extend(pt));
        (map as unknown as { fitBounds: (b: unknown, pad?: number) => void }).fitBounds(bounds, 48);
      }
      onSummaryRef.current(null, notice);
    };

    const computeRoutes = routesLib?.Route?.computeRoutes;
    if (!computeRoutes) {
      drawDirectFallback('Showing direct hub-to-home path while route service loads.');
      return;
    }

    let cancelled = false;
    let activePromise: Promise<{ routes?: ComputedRoute[] }>;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const intermediates = (waypointsRef.current ?? []).map((wp) => ({
        location: { lat: wp.lat, lng: wp.lng },
      }));

      const req: Record<string, unknown> = {
        origin: { lat: originRef.current.lat, lng: originRef.current.lng },
        destination: { lat: destinationRef.current.lat, lng: destinationRef.current.lng },
        ...(intermediates.length > 0 ? { intermediates } : {}),
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = computeRoutes(req);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then((resp) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;

        const primaryRoute = resp?.routes?.[0];
        if (!primaryRoute || !primaryRoute.createPolylines) {
          drawDirectFallback('Showing direct corridor between farm hub and drop address.');
          return;
        }

        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((poly) => {
          poly.setOptions({
            strokeColor: '#2E7D32',
            strokeOpacity: 0.92,
            strokeWeight: 5,
          });
          poly.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          (map as unknown as { fitBounds: (b: unknown, pad?: number) => void }).fitBounds(
            primaryRoute.viewport,
            48,
          );
        }

        onSummaryRef.current(
          {
            distanceMeters: primaryRoute.distanceMeters ?? 0,
            durationMillis: primaryRoute.durationMillis ?? 0,
            fallback: false,
          },
          null,
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        drawDirectFallback('Direct hub corridor displayed (turn-by-turn route unavailable right now).');
      });

    return () => {
      cancelled = true;
    };
  }, [map, routesLib, originKey, destinationKey, waypointsKey]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function FarmLocationMarker({
  farmer,
  position,
  onVisitFarm,
}: {
  farmer: Farmer;
  position: LatLngPoint;
  onVisitFarm?: (farmerId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: position.lat, lng: position.lng }}
        title={`${farmer.name} — ${farmer.location}`}
        onClick={() => setOpen(true)}
      >
        <Pin
          background={farmer.verified ? '#2E7D32' : '#FF6B1A'}
          borderColor="#FFFFFF"
          glyphColor="#FFFFFF"
          scale={1.15}
        />
      </AdvancedMarker>
      {open && marker && (
        <InfoWindow anchor={marker} maxWidth={250} onCloseClick={() => setOpen(false)}>
          <div className="p-1 text-[#1F2A24] space-y-1.5">
            <div className="flex items-center gap-1 font-bold text-sm leading-tight">
              <span>{farmer.name}</span>
              {farmer.verified && (
                <BadgeCheck className="w-4 h-4 text-[#2E7D32] shrink-0" aria-hidden="true" />
              )}
            </div>
            <p className="text-xs text-[#4E5D53]">
              {farmer.ownerName} · {farmer.location}
            </p>
            <p className="text-xs font-medium tabular-nums">
              ★ {farmer.rating.toFixed(1)} · {farmer.distanceKm} km · {farmer.acres} acres
            </p>
            {onVisitFarm && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onVisitFarm(farmer.id);
                }}
                className="mt-1 inline-flex items-center text-xs font-bold text-[#2E7D32] hover:underline cursor-pointer"
              >
                Visit Farm Profile →
              </button>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function FarmLiveRouteMap({
  origin,
  destination,
  waypoints = [],
  riderPosition,
  regionCode = 'IN',
  heightClass = 'h-[320px]',
  title = 'Live Neighborhood Route',
  fallbackDistanceKm,
  fallbackEtaMin,
}: {
  origin: LatLngPoint;
  destination: LatLngPoint;
  waypoints?: LatLngPoint[];
  riderPosition?: LatLngPoint;
  regionCode?: RegionCode;
  heightClass?: string;
  title?: string;
  fallbackDistanceKm?: number;
  fallbackEtaMin?: number;
}) {
  const [summary, setSummary] = useState<RouteSummary | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!MAPS_API_KEY) {
    return (
      <div className={`w-full ${heightClass} rounded-xl bg-[var(--f2h-surface-muted)] border border-[var(--f2h-border)] flex flex-col items-center justify-center p-6 text-center gap-2`}>
        <MapPin className="w-8 h-8 text-[#2E7D32]" aria-hidden="true" />
        <p className="text-sm font-semibold text-[var(--f2h-ink)]">{title}</p>
        <p className="text-xs text-[var(--f2h-ink-muted)] max-w-sm">
          Interactive Google Map requires a configured <code>VITE_GOOGLE_MAPS_API_KEY</code> in Settings &gt; Secrets.
        </p>
      </div>
    );
  }

  const distanceText = summary
    ? `${(summary.distanceMeters / 1000).toFixed(1)} km`
    : fallbackDistanceKm
      ? `${fallbackDistanceKm.toFixed(1)} km`
      : 'Calculating...';
  const etaText = summary
    ? `${Math.max(1, Math.round(summary.durationMillis / 60000))} min`
    : fallbackEtaMin
      ? `${fallbackEtaMin} min`
      : '';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-bold text-[var(--f2h-ink)] inline-flex items-center gap-2">
          <RouteIcon className="w-4 h-4 text-[#2E7D32]" aria-hidden="true" />
          {title}
        </span>
        <span className="text-xs font-medium text-[var(--f2h-ink-muted)] tabular-nums">
          {distanceText}
          {etaText ? ` · ETA ${etaText}` : ''}
        </span>
      </div>

      <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-[var(--f2h-border)]`}>
        <GoogleMap
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={ATTRIBUTION_IDS}
          defaultCenter={{
            lat: (origin.lat + destination.lat) / 2,
            lng: (origin.lng + destination.lng) / 2,
          }}
          defaultZoom={12}
          gestureHandling="cooperative"
          fullscreenControl={true}
          mapTypeControl={false}
          streetViewControl={false}
          className="w-full h-full"
        >
          <RoutePolylineLayer
            origin={origin}
            destination={destination}
            waypoints={waypoints}
            onSummary={(nextSummary, nextNotice) => {
              setSummary(nextSummary);
              setNotice(nextNotice);
            }}
          />

          <AdvancedMarker position={{ lat: origin.lat, lng: origin.lng }} title={origin.label ?? 'Farm Hub'}>
            <Pin background="#2E7D32" borderColor="#FFFFFF" glyphColor="#FFFFFF" scale={1.15} />
          </AdvancedMarker>

          {waypoints.map((wp, idx) => (
            <AdvancedMarker key={`wp-${idx}-${wp.lat}`} position={{ lat: wp.lat, lng: wp.lng }} title={wp.label ?? `Stop ${idx + 1}`}>
              <Pin background="#1F2A24" borderColor="#FFFFFF" glyphColor="#FFFFFF" scale={1.0} />
            </AdvancedMarker>
          ))}

          {riderPosition && (
            <AdvancedMarker position={{ lat: riderPosition.lat, lng: riderPosition.lng }} title={riderPosition.label ?? 'Delivery Partner'}>
              <div className="flex items-center gap-1 rounded-full bg-[#FF6B1A] text-white px-2.5 py-1 text-[11px] font-bold shadow-lg border-2 border-white">
                <Navigation className="w-3 h-3" aria-hidden="true" />
                <span>Rider</span>
              </div>
            </AdvancedMarker>
          )}

          <AdvancedMarker position={{ lat: destination.lat, lng: destination.lng }} title={destination.label ?? 'Customer Home'}>
            <Pin background="#1F2A24" borderColor="#FFFFFF" glyphColor="#FFFFFF" scale={1.15} />
          </AdvancedMarker>
        </GoogleMap>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--f2h-ink-muted)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2E7D32]" aria-hidden="true" />
            {origin.label ?? 'Farm Hub'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1F2A24]" aria-hidden="true" />
            {destination.label ?? 'Delivery Drop'}
          </span>
          {riderPosition && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B1A]" aria-hidden="true" />
              Partner Live Position
            </span>
          )}
        </div>
        {notice && <span className="text-[11px] text-[var(--f2h-ink-subtle)]">{notice}</span>}
      </div>
    </div>
  );
}

export function FarmLocationsMap({
  farmers,
  focusedFarmerId,
  regionCode = 'IN',
  heightClass = 'h-[360px]',
  onVisitFarm,
}: {
  farmers: Farmer[];
  focusedFarmerId?: string;
  regionCode?: RegionCode;
  heightClass?: string;
  onVisitFarm?: (farmerId: string) => void;
}) {
  const locale = getRegionLanguage(regionCode);
  const focused = focusedFarmerId ? FARM_COORDS[focusedFarmerId] : undefined;
  const center = focused ?? { lat: 18.8, lng: 74.2 };
  const zoom = focused ? 10 : 5;

  if (!MAPS_API_KEY) {
    return (
      <div className={`w-full ${heightClass} rounded-2xl bg-[var(--f2h-surface-muted)] border border-[var(--f2h-border)] flex flex-col items-center justify-center p-6 text-center gap-2`}>
        <MapPin className="w-8 h-8 text-[#2E7D32]" aria-hidden="true" />
        <p className="text-sm font-semibold text-[var(--f2h-ink)]">Partner Farm Locations Map</p>
        <p className="text-xs text-[var(--f2h-ink-muted)] max-w-sm">
          Add <code>VITE_GOOGLE_MAPS_API_KEY</code> in Settings &gt; Secrets to explore partner farms on Google Maps.
        </p>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[var(--f2h-border)] shadow-sm`}>
      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={ATTRIBUTION_IDS}
        defaultCenter={{ lat: center.lat, lng: center.lng }}
        defaultZoom={zoom}
        gestureHandling="cooperative"
        streetViewControl={false}
        mapTypeControl={false}
        className="w-full h-full"
      >
        {farmers.map((farmer) => {
          const pt = FARM_COORDS[farmer.id] ?? {
            lat: 19.7515 + Math.sin(farmer.distanceKm) * 0.3,
            lng: 75.7139 + Math.cos(farmer.distanceKm) * 0.3,
          };
          return (
            <FarmLocationMarker
              key={farmer.id}
              farmer={farmer}
              position={pt}
              onVisitFarm={onVisitFarm}
            />
          );
        })}
      </GoogleMap>
    </div>
  );
}
