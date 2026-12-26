"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getCurrentPosition,
  describeGeoError,
  type GeoError,
} from "@/lib/geolocation";

type Status = "idle" | "locating" | "success" | "error";

type Props = {
  latitudeInputId: string;
  longitudeInputId: string;
  disabled?: boolean;
};

export function UseLocationButton({
  latitudeInputId,
  longitudeInputId,
  disabled,
}: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function handleClick() {
    setStatus("locating");
    setMessage(null);
    try {
      const reading = await getCurrentPosition();
      const latInput = document.getElementById(
        latitudeInputId,
      ) as HTMLInputElement | null;
      const lngInput = document.getElementById(
        longitudeInputId,
      ) as HTMLInputElement | null;
      if (latInput && lngInput) {
        latInput.value = String(reading.latitude);
        lngInput.value = String(reading.longitude);
        latInput.dispatchEvent(new Event("input", { bubbles: true }));
        lngInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
      setStatus("success");
      setMessage(
        `Lokasi terdeteksi (akurasi sekitar ${reading.accuracyM} m).`,
      );
    } catch (error) {
      setStatus("error");
      setMessage(describeGeoError(error as GeoError));
    }
  }

  return (
    <div className="space-y-1.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleClick}
        disabled={disabled || status === "locating"}
      >
        <MapPin aria-hidden="true" />
        {status === "locating" ? "Mendeteksi..." : "Pakai lokasi saya"}
      </Button>
      {message && (
        <p
          role={status === "error" ? "alert" : "status"}
          className={
            status === "error" ? "text-sm text-destructive" : "text-sm text-success"
          }
        >
          {message}
        </p>
      )}
    </div>
  );
}
