import { useEffect, useState } from "react";
import { API_BASE_URL } from "../api";

/**
 * Subscribes to real-time KOT status updates via Server-Sent Events (SSE).
 */
export function useKotStream(token, onEvent) {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!token) {
      setConnected(false);
      return;
    }

    const url = `${API_BASE_URL}/api/v1/kots/stream?token=${encodeURIComponent(token)}`;
    const source = new EventSource(url);

    source.addEventListener("connected", () => setConnected(true));
    source.addEventListener("kot-update", (e) => {
      try {
        onEvent?.(JSON.parse(e.data));
      } catch {
        onEvent?.();
      }
    });
    source.onerror = () => setConnected(false);

    return () => {
      setConnected(false);
      source.close();
    };
  }, [token, onEvent]);

  return connected;
}
