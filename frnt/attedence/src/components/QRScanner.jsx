import { Html5QrcodeScanner, Html5Qrcode } from "html5-qrcode";
import { useEffect } from "react";

function QRScanner() {

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      "reader",
      { fps: 10, qrbox: 250 },
      false
    );

    scanner.render(
      (decodedText) => {
        alert("Scanned Result: " + decodedText);
        scanner.clear();
      },
      (error) => {
        console.log(error);
      }
    );

    return () => {
      scanner.clear().catch(() => {});
    };
  }, []);

  const scanFromGallery = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const html5QrCode = new Html5Qrcode("image-reader");
    const result = await html5QrCode.scanFile(file, true);
    alert("Scanned from Gallery: " + result);
  };

  return (
    <div>
      <h2>QR Code Scan</h2>

      {/* Camera scan */}
      <div id="reader" style={{ width: "300px" }}></div>

      <br />

      {/* Upload from gallery */}
      <input type="file" accept="image/*" onChange={scanFromGallery} />

      <div id="image-reader"></div>
    </div>
  );
}

export default QRScanner;
