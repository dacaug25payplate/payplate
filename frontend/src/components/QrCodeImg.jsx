import { useEffect, useState } from "react";
import QRCode from "qrcode";

function QrCodeImg({ value, size = 180, alt = "Table QR code", className = "" }) {
  const [dataUrl, setDataUrl] = useState("");

  useEffect(() => {
    let active = true;
    if (!value) return;
    QRCode.toDataURL(value, { width: size, margin: 1, errorCorrectionLevel: "M" })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        className={`pp-skeleton ${className}`}
        style={{ width: size, height: size }}
        aria-label="Generating QR code"
      />
    );
  }

  return <img src={dataUrl} width={size} height={size} alt={alt} className={className} />;
}

export default QrCodeImg;
