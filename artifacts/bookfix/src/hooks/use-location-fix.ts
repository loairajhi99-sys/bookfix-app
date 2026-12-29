import { useCallback, useState } from 'react';

export interface Coordinates {
  lat: number;
  lng: number;
}

/** Asks the browser for the current position, only when the user requests it. */
export function useLocationFix() {
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locate = useCallback((onFound?: (coords: Coordinates) => void) => {
    if (!navigator.geolocation) {
      setError('متصفحك لا يدعم تحديد الموقع.');
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords: found }) => {
        const next = { lat: found.latitude, lng: found.longitude };
        setCoords(next);
        setLocating(false);
        onFound?.(next);
      },
      (failure) => {
        setLocating(false);
        setError(
          failure.code === failure.PERMISSION_DENIED
            ? 'لم تسمح بالوصول إلى موقعك. فعّل الإذن من إعدادات المتصفح ثم حاول مرة أخرى.'
            : 'تعذر تحديد موقعك الآن. حاول مرة أخرى.',
        );
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 },
    );
  }, []);

  return { coords, locating, error, locate };
}
