/**
 * ============================================================================
 * SECTION: GOOGLE MAPS INTEGRATION (PINS, LIVE GPS & MULTI-STOP ROUTES)
 * FILE:    src/components/maps/FarmMap.tsx
 * PURPOSE: Shared FarmMapsProvider, interactive partner farm map (AdvancedMarker + InfoWindow), and live multi-stop delivery route map (Routes API).
 * API/ENV: VITE_GOOGLE_MAPS_API_KEY (client-side env key) | @vis.gl/react-google-maps (marker & routes libraries)
 * EDIT:    Update farm/hub coordinates in `FARM_COORDS` / `HUB_AND_DROP_BY_PIN` here. Keep the shared provider mounted once in App.tsx.
 * ============================================================================
 */
// Source: Adapted from Google Maps Platform Code Assist React patterns (@vis.gl/react-google-maps)
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { AlertTriangle, BadgeCheck, Loader2, MapPin, Navigation, Route as RouteIcon } from 'lucide-react';
import type { DeliveryTask, Farmer, Order, RegionCode } from '../../types';

/**
 * ============================================================================
 * API KEY SECTION: Google Maps Platform (Client-side)
 * Reads VITE_GOOGLE_MAPS_API_KEY from Render Environment / .env / build config.
 * Restrict this key by HTTP referrer and enabled APIs in Google Cloud Console.
 * ============================================================================
 */
const RAW_MAPS_API_KEY = ((import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '').trim();
const IS_PLACEHOLDER_KEY =
  !RAW_MAPS_API_KEY ||
  /^(MY_|YOUR_|PLACEHOLDER|REPLACE_|INSERT_)/i.test(RAW_MAPS_API_KEY);
export const MAPS_API_KEY = IS_PLACEHOLDER_KEY ? '' : RAW_MAPS_API_KEY;
export const IS_MAPS_CONFIGURED = Boolean(MAPS_API_KEY);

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
      onError={(err) => {
        console.error('Google Maps API failed to load:', err);
        window.dispatchEvent(new CustomEvent('gmp-load-error', { detail: String(err ?? '') }));
      }}
    >
      {children}
    </APIProvider>
  );
}

export interface LatLngPoint {
  lat: number;
  lng: number;
  label?: string;
  subtitle?: string;
}

export interface RouteStopPoint extends LatLngPoint {
  orderId: string;
  stopNumber: number;
  stage: DeliveryTask['stage'];
}

export interface DeliveryRoutePlan {
  origin: LatLngPoint;
  waypoints: RouteStopPoint[];
  destination: LatLngPoint;
  allStops: RouteStopPoint[];
  fallbackDistanceKm: number;
  fallbackEtaMin: number;
}

// Application coordinates for Fam2Home's seeded partner farms & hubs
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

function inferPinFromText(text: string): string | null {
  const pinMatch = text.match(/\b(400001|411004|560038|110003|422001)\b/);
  if (pinMatch) return pinMatch[1];
  const lower = text.toLowerCase();
  if (lower.includes('pune') || lower.includes('deccan')) return '411004';
  if (lower.includes('bengaluru') || lower.includes('bangalore') || lower.includes('indiranagar')) return '560038';
  if (lower.includes('delhi') || lower.includes('jor bagh')) return '110003';
  if (lower.includes('nashik') || lower.includes('college rd')) return '422001';
  if (lower.includes('mumbai') || lower.includes('bandra') || lower.includes('fort')) return '400001';
  return null;
}

export function getOrderRouteCoords(order: Order) {
  const match =
    HUB_AND_DROP_BY_PIN[order.address.pinCode] ??
    HUB_AND_DROP_BY_PIN[inferPinFromText(`${order.address.city} ${order.address.line1}`) ?? '400001'] ??
    HUB_AND_DROP_BY_PIN['400001'];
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

/**
 * Builds a delivery route plan directly from assigned DeliveryTasks & matched Orders.
 * Never invents fake customer addresses or GPS points; resolves known hub zones only.
 */
export function buildDeliveryRoutePlan(
  tasks: DeliveryTask[],
  orders: Order[],
  focusedOrderId?: string | null,
): DeliveryRoutePlan | null {
  if (tasks.length === 0) return null;

  const activeTasks = focusedOrderId
    ? tasks.filter((t) => t.orderId === focusedOrderId)
    : tasks.filter((t) => t.stage !== 'delivered');

  const sourceTasks = activeTasks.length > 0 ? activeTasks : [tasks[0]];
  const orderById = Object.fromEntries(orders.map((o) => [o.id, o]));

  const stops: RouteStopPoint[] = sourceTasks.map((task, idx) => {
    const matchedOrder = orderById[task.orderId];
    const resolvedPin =
      (matchedOrder?.address.pinCode && HUB_AND_DROP_BY_PIN[matchedOrder.address.pinCode]
        ? matchedOrder.address.pinCode
        : null) ??
      inferPinFromText(`${task.pickupFarm} ${task.dropAddress}`) ??
      '400001';
    const zone = HUB_AND_DROP_BY_PIN[resolvedPin] ?? HUB_AND_DROP_BY_PIN['400001'];
    return {
      lat: zone.drop.lat,
      lng: zone.drop.lng,
      label: matchedOrder
        ? `${matchedOrder.address.line1}, ${matchedOrder.address.city}`
        : task.dropAddress,
      subtitle: `${task.orderId} · ${task.stage.replace('_', ' ')}`,
      orderId: task.orderId,
      stopNumber: idx + 1,
      stage: task.stage,
    };
  });

  const primaryTask = sourceTasks[0];
  const primaryOrder = orderById[primaryTask.orderId];
  const originPin =
    (primaryOrder?.address.pinCode && HUB_AND_DROP_BY_PIN[primaryOrder.address.pinCode]
      ? primaryOrder.address.pinCode
      : null) ??
    inferPinFromText(primaryTask.pickupFarm) ??
    '400001';
  const originZone = HUB_AND_DROP_BY_PIN[originPin] ?? HUB_AND_DROP_BY_PIN['400001'];

  const origin: LatLngPoint = {
    lat: originZone.hub.lat,
    lng: originZone.hub.lng,
    label: primaryTask.pickupFarm || originZone.hub.label,
    subtitle: 'Pickup Hub',
  };

  const destination = stops[stops.length - 1];
  const waypoints = stops.slice(0, -1);

  return {
    origin,
    waypoints,
    destination,
    allStops: stops,
    fallbackDistanceKm: sourceTasks.reduce((sum, t) => sum + t.distanceKm, 0),
    fallbackEtaMin: Math.max(...sourceTasks.map((t) => t.etaMinutes), 1),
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

export interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
  optimizedOrder?: number[];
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
  optimizedIntermediateWaypointIndices?: number[];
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

function useMapAuthErrorState(): string | null {
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const onQuota = () => {
      setAuthError('Google Maps quota or billing limit reached. Please check your Google Cloud project billing & quotas.');
    };
    const onLoadErr = () => {
      setAuthError('Unable to load Google Maps JavaScript API. Check network connectivity, HTTP referrer restrictions, and enabled APIs.');
    };
    window.addEventListener('gmp-quota-exceeded', onQuota);
    window.addEventListener('gmp-load-error', onLoadErr);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuota);
      window.removeEventListener('gmp-load-error', onLoadErr);
    };
  }, []);

  return authError;
}

function MapBoundsFitter({ points }: { points: LatLngPoint[] }) {
  const map = useMap();
  const pointsKey = points.map(serializePoint).join('|');
  const lastKeyRef = useRef('');

  useEffect(() => {
    if (!map || points.length === 0 || lastKeyRef.current === pointsKey) return;
    const gmaps = getGoogleMaps();
    if (!gmaps?.LatLngBounds) return;
    if (points.length === 1) {
      map.setCenter({ lat: points[0].lat, lng: points[0].lng });
      map.setZoom(13);
      lastKeyRef.current = pointsKey;
      return;
    }
    const bounds = new gmaps.LatLngBounds();
    points.forEach((pt) => bounds.extend({ lat: pt.lat, lng: pt.lng }));
    (map as unknown as { fitBounds: (b: unknown, pad?: number) => void }).fitBounds(bounds, 56);
    lastKeyRef.current = pointsKey;
  }, [map, pointsKey, points]);

  return null;
}

function RoutePolylineLayer({
  origin,
  destination,
  waypoints,
  optimizeStops,
  onSummary,
}: {
  origin: LatLngPoint;
  destination: LatLngPoint;
  waypoints?: LatLngPoint[];
  optimizeStops?: boolean;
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
  const optimizeFlag = Boolean(optimizeStops && (waypoints?.length ?? 0) > 1);

  useEffect(() => {
    if (!map) return;

    const requestKey = `${originKey}->${waypointsKey}->${destinationKey}:DRIVING:${optimizeFlag ? 'OPT' : 'SEQ'}`;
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
        (map as unknown as { fitBounds: (b: unknown, pad?: number) => void }).fitBounds(bounds, 52);
      }
      onSummaryRef.current(null, notice);
    };

    const computeRoutes = routesLib?.Route?.computeRoutes;
    if (!computeRoutes) {
      drawDirectFallback('Showing direct hub-to-home corridor while Routes API initializes.');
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
        ...(optimizeFlag ? { optimizeWaypointOrder: true } : {}),
        travelMode: 'DRIVING',
        fields: [
          'path',
          'distanceMeters',
          'durationMillis',
          'viewport',
          ...(optimizeFlag ? ['optimizedIntermediateWaypointIndices'] : []),
        ],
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
            52,
          );
        }

        onSummaryRef.current(
          {
            distanceMeters: primaryRoute.distanceMeters ?? 0,
            durationMillis: primaryRoute.durationMillis ?? 0,
            optimizedOrder: primaryRoute.optimizedIntermediateWaypointIndices,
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
        drawDirectFallback(
          'Direct corridor shown (ensure Routes API is enabled in Google Cloud Console for turn-by-turn routing).',
        );
      });

    return () => {
      cancelled = true;
    };
  }, [map, routesLib, originKey, destinationKey, waypointsKey, optimizeFlag]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function InteractivePinMarker({
  position,
  background,
  glyphText,
  scale = 1.15,
  title,
  subtitle,
  badge,
}: {
  position: LatLngPoint;
  background: string;
  glyphText?: string;
  scale?: number;
  title: string;
  subtitle?: string;
  badge?: string;
}) {
  const [open, setOpen] = useState(false);
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: position.lat, lng: position.lng }}
        title={title}
        onClick={() => setOpen(true)}
      >
        <Pin
          background={background}
          borderColor="#FFFFFF"
          glyphColor="#FFFFFF"
          glyphText={glyphText}
          scale={scale}
        />
      </AdvancedMarker>
      {open && marker && (
        <InfoWindow anchor={marker} maxWidth={240} onCloseClick={() => setOpen(false)}>
          <div className="p-1 text-[#1F2A24] space-y-1">
            {badge && (
              <span className="inline-block text-[10px] font-bold uppercase tracking-wide text-[#2E7D32]">
                {badge}
              </span>
            )}
            <div className="font-bold text-xs leading-snug">{title}</div>
            {subtitle && <p className="text-[11px] text-[#4E5D53]">{subtitle}</p>}
          </div>
        </InfoWindow>
      )}
    </>
  );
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

function MapsMissingKeyCard({
  heightClass,
  title,
  description,
  children,
}: {
  heightClass: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={`w-full ${heightClass} rounded-xl bg-[var(--f2h-surface-muted)] border border-[var(--f2h-border)] flex flex-col items-center justify-center p-6 text-center gap-2.5`}
    >
      <MapPin className="w-8 h-8 text-[#2E7D32]" aria-hidden="true" />
      <p className="text-sm font-bold text-[var(--f2h-ink)]">{title}</p>
      <p className="text-xs text-[var(--f2h-ink-muted)] max-w-md leading-relaxed">{description}</p>
      <div className="rounded-lg bg-[var(--f2h-surface)] border border-[var(--f2h-border)] px-3 py-1.5 text-[11px] text-[var(--f2h-ink-muted)] font-mono">
        VITE_GOOGLE_MAPS_API_KEY
      </div>
      {children}
    </div>
  );
}

function MapLoadingOrErrorOverlay() {
  const status = useApiLoadingStatus();
  const runtimeError = useMapAuthErrorState();

  if (runtimeError || status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="absolute inset-0 z-20 bg-[var(--f2h-surface)]/95 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center gap-2">
        <AlertTriangle className="w-7 h-7 text-[#B45309]" aria-hidden="true" />
        <p className="text-sm font-bold text-[var(--f2h-ink)]">Google Map Unavailable</p>
        <p className="text-xs text-[var(--f2h-ink-muted)] max-w-sm leading-relaxed">
          {runtimeError ??
            'Google Maps rejected the API key or could not load. Confirm Maps JavaScript API and Routes API are enabled, billing is active, and HTTP referrer restrictions allow this domain.'}
        </p>
      </div>
    );
  }

  if (status === APILoadingStatus.LOADING || status === APILoadingStatus.NOT_LOADED) {
    return (
      <div className="absolute inset-0 z-10 bg-[var(--f2h-surface-muted)]/90 flex flex-col items-center justify-center gap-2 text-xs font-medium text-[var(--f2h-ink-muted)]">
        <Loader2 className="w-5 h-5 animate-spin text-[#2E7D32]" aria-hidden="true" />
        <span>Loading interactive Google Map...</span>
      </div>
    );
  }

  return null;
}

export function FarmLiveRouteMap({
  origin,
  destination,
  waypoints = [],
  riderPosition,
  optimizeStops = true,
  regionCode = 'IN',
  heightClass = 'h-[320px]',
  title = 'Live Neighborhood Route',
  fallbackDistanceKm,
  fallbackEtaMin,
  onRouteSummary,
}: {
  origin: LatLngPoint;
  destination: LatLngPoint;
  waypoints?: LatLngPoint[];
  riderPosition?: LatLngPoint;
  optimizeStops?: boolean;
  regionCode?: RegionCode;
  heightClass?: string;
  title?: string;
  fallbackDistanceKm?: number;
  fallbackEtaMin?: number;
  onRouteSummary?: (summary: RouteSummary | null) => void;
}) {
  const [summary, setSummary] = useState<RouteSummary | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fitPoints = useMemo(
    () => [origin, ...waypoints, destination, ...(riderPosition ? [riderPosition] : [])],
    [origin, waypoints, destination, riderPosition],
  );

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

  if (!MAPS_API_KEY) {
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
        <MapsMissingKeyCard
          heightClass={heightClass}
          title={title}
          description="Set VITE_GOOGLE_MAPS_API_KEY in your Render Environment (and redeploy), .env file, or Settings > Secrets to enable the interactive map and live route."
        />
        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--f2h-ink-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2E7D32]" aria-hidden="true" />
            Pickup: {origin.label ?? 'Farm Hub'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1F2A24]" aria-hidden="true" />
            Drop: {destination.label ?? 'Delivery Drop'}
          </span>
          {riderPosition && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B1A]" aria-hidden="true" />
              Partner Live Position
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-region={regionCode}>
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
        <MapLoadingOrErrorOverlay />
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
          <MapBoundsFitter points={fitPoints} />
          <RoutePolylineLayer
            origin={origin}
            destination={destination}
            waypoints={waypoints}
            optimizeStops={optimizeStops}
            onSummary={(nextSummary, nextNotice) => {
              setSummary(nextSummary);
              setNotice(nextNotice);
              onRouteSummary?.(nextSummary);
            }}
          />

          <InteractivePinMarker
            position={origin}
            background="#2E7D32"
            glyphText="H"
            scale={1.2}
            badge="Pickup Hub"
            title={origin.label ?? 'Farm Hub'}
            subtitle={origin.subtitle ?? 'Pickup point for assigned order'}
          />

          {waypoints.map((wp, idx) => (
            <InteractivePinMarker
              key={`wp-${idx}-${wp.lat}-${wp.lng}`}
              position={wp}
              background="#1565C0"
              glyphText={`${idx + 1}`}
              scale={1.1}
              badge={`Stop ${idx + 1}`}
              title={wp.label ?? `Delivery Stop ${idx + 1}`}
              subtitle={wp.subtitle}
            />
          ))}

          {riderPosition && (
            <AdvancedMarker
              position={{ lat: riderPosition.lat, lng: riderPosition.lng }}
              title={riderPosition.label ?? 'Delivery Partner Live Location'}
              zIndex={40}
            >
              <div className="flex items-center gap-1 rounded-full bg-[#FF6B1A] text-white px-2.5 py-1 text-[11px] font-bold shadow-lg border-2 border-white">
                <Navigation className="w-3 h-3" aria-hidden="true" />
                <span>{riderPosition.label?.includes('GPS') ? 'Live GPS' : 'Rider'}</span>
              </div>
            </AdvancedMarker>
          )}

          <InteractivePinMarker
            position={destination}
            background="#1F2A24"
            glyphText={waypoints.length > 0 ? `${waypoints.length + 1}` : 'D'}
            scale={1.2}
            badge="Customer Drop"
            title={destination.label ?? 'Customer Home'}
            subtitle={destination.subtitle}
          />
        </GoogleMap>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--f2h-ink-muted)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2E7D32]" aria-hidden="true" />
            {origin.label ?? 'Farm Hub'}
          </span>
          {waypoints.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1565C0]" aria-hidden="true" />
              {waypoints.length} Intermediate Stop{waypoints.length === 1 ? '' : 's'}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1F2A24]" aria-hidden="true" />
            {destination.label ?? 'Delivery Drop'}
          </span>
          {riderPosition && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B1A]" aria-hidden="true" />
              {riderPosition.label ?? 'Partner Position'}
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
  const focused = focusedFarmerId ? FARM_COORDS[focusedFarmerId] : undefined;
  const center = focused ?? { lat: 18.8, lng: 74.2 };
  const zoom = focused ? 10 : 5;

  const farmerPoints = useMemo(
    () =>
      farmers.map((farmer) => ({
        farmer,
        position: FARM_COORDS[farmer.id] ?? {
          lat: 19.7515 + Math.sin(farmer.distanceKm) * 0.3,
          lng: 75.7139 + Math.cos(farmer.distanceKm) * 0.3,
          label: farmer.name,
        },
      })),
    [farmers],
  );

  if (farmers.length === 0) {
    return (
      <div className={`w-full ${heightClass} rounded-2xl bg-[var(--f2h-surface-muted)] border border-[var(--f2h-border)] flex flex-col items-center justify-center p-6 text-center gap-2`}>
        <MapPin className="w-8 h-8 text-[var(--f2h-ink-subtle)]" aria-hidden="true" />
        <p className="text-sm font-semibold text-[var(--f2h-ink)]">No partner farms to display</p>
        <p className="text-xs text-[var(--f2h-ink-muted)]">Verified farm pins will appear here once farms are added.</p>
      </div>
    );
  }

  if (!MAPS_API_KEY) {
    return (
      <MapsMissingKeyCard
        heightClass={heightClass}
        title="Partner Farm Locations Map"
        description="Set VITE_GOOGLE_MAPS_API_KEY in your Render Environment (and redeploy), .env file, or Settings > Secrets to explore verified partner farms on Google Maps."
      />
    );
  }

  return (
    <div
      data-region={regionCode}
      className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[var(--f2h-border)] shadow-sm`}
    >
      <MapLoadingOrErrorOverlay />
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
        <MapBoundsFitter points={focused ? [focused] : farmerPoints.map((fp) => fp.position)} />
        {farmerPoints.map(({ farmer, position }) => (
          <FarmLocationMarker
            key={farmer.id}
            farmer={farmer}
            position={position}
            onVisitFarm={onVisitFarm}
          />
        ))}
      </GoogleMap>
    </div>
  );
}
