import { useState } from "react";
import { QRCodeCanvas } from "qrcode.react";

function QRGenerator() {
  const [text, setText] = useState("");

  return (
    <div>
      <h2>QR Code Generate</h2>

      <input
        type="text"
        placeholder="Enter Student ID"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      <br /><br />

      {text && <QRCodeCanvas value={text} size={200} />}
    </div>
  );
}

export default QRGenerator;
