export type GeoError =
  | { kind: "unsupported" }
  | { kind: "denied" }
  | { kind: "unavailable"; message: string }
  | { kind: "timeout" }
  | { kind: "unknown"; message: string };

export type GeoReading = {
  latitude: number;
  longitude: number;
  accuracyM: number;
};

export function isGeolocationSupported(): boolean {
  return typeof navigator !== "undefined" && "geolocation" in navigator;
}

export function getCurrentPosition(): Promise<GeoReading> {
  return new Promise((resolve, reject) => {
    if (!isGeolocationSupported()) {
      reject({ kind: "unsupported" } satisfies GeoError);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyM: Math.round(position.coords.accuracy),
        });
      },
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            reject({ kind: "denied" } satisfies GeoError);
            break;
          case error.POSITION_UNAVAILABLE:
            reject({
              kind: "unavailable",
              message: error.message,
            } satisfies GeoError);
            break;
          case error.TIMEOUT:
            reject({ kind: "timeout" } satisfies GeoError);
            break;
          default:
            reject({
              kind: "unknown",
              message: error.message,
            } satisfies GeoError);
        }
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    );
  });
}

export function describeGeoError(error: GeoError): string {
  switch (error.kind) {
    case "unsupported":
      return "Perangkat ini tidak mendukung GPS.";
    case "denied":
      return "Izin lokasi ditolak. Aktifkan di pengaturan browser, lalu coba lagi.";
    case "unavailable":
      return "Lokasi tidak bisa dideteksi. Pindah ke tempat terbuka lalu coba lagi.";
    case "timeout":
      return "Deteksi lokasi terlalu lama. Coba lagi.";
    case "unknown":
      return error.message || "Gagal mengambil lokasi. Coba lagi.";
  }
}
