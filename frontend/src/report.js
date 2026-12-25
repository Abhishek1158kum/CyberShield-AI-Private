// A self-contained image PDF keeps the browser's Unicode font rendering.
export async function pdf(r) {
  const pages = [],
    canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const c = canvas.getContext("2d");
  let y;
  function page() {
    c.fillStyle = "white";
    c.fillRect(0, 0, 1240, 1754);
    c.fillStyle = "#0b2532";
    c.fillRect(0, 0, 1240, 158);
    c.fillStyle = "#62efcc";
    c.font = "bold 42px Segoe UI, sans-serif";
    c.fillText("CyberShield AI", 74, 95);
    c.fillStyle = "white";
    c.font = "23px Segoe UI, sans-serif";
    c.fillText("SECURITY REPORT    /    " + (pages.length + 1), 855, 91);
    y = 234;
  }
  function finish() {
    c.fillStyle = "#486473";
    c.font = "21px Segoe UI, sans-serif";
    c.fillText(
      "PRIVATE   /   CYBERSHIELD AI                                      " +
        (r.demo ? "DEMO REPORT" : "REVIEW BEFORE SHARING"),
      74,
      1710,
    );
    pages.push(atob(canvas.toDataURL("image/jpeg", 0.93).split(",")[1]));
  }
  function line(text, bold = false) {
    const font = bold
      ? "bold 32px Segoe UI, sans-serif"
      : "24px Segoe UI, sans-serif";
    function draw(str) {
      if (y > 1660) {
        finish();
        page();
      }
      c.font = font;
      c.fillStyle = bold ? "#07695a" : "#25394c";
      c.fillText(str, 74, y);
      y += bold ? 49 : 38;
    }
    c.font = font;
    for (const para of String(text).split("\n")) {
      let row = "";
      for (const word of para.split(/\s+/)) {
        if (c.measureText(row + " " + word).width > 1080 && row) {
          draw(row);
          row = "";
        }
        for (const ch of word) {
          if (c.measureText(row + ch).width > 1080) {
            draw(row);
            row = "";
          }
          row += ch;
        }
        row += " ";
      }
      draw(row);
    }
    y += 10;
  }
  page();
  line(
    (r.demo ? "DEMO / " : "") +
      r.kind.toUpperCase() +
      "   /   " +
      r.risk.toUpperCase() +
      "   /   " +
      r.score +
      " of 100",
    true,
  );
  c.fillStyle = "#e5eef1";
  c.fillRect(74, y, 1080, 16);
  c.fillStyle =
    r.score >= 60 ? "#c43353" : r.score >= 30 ? "#b87106" : "#098473";
  c.fillRect(74, y, r.score * 10.8, 16);
  y += 65;
  line(r.target);
  line(new Date(r.created_at).toISOString() + "   /   " + r.id);
  line(r.method);
  if (r.model) {
    line("URL classifier", true);
    line(r.model.verdict + " - " + r.model.note);
  }
  line("Detected signals", true);
  if (!r.signals.length) line("No signals matched. Safety is unknown.");
  r.signals.forEach((s) =>
    line("+" + s.points + "  " + s.title + " - " + s.detail),
  );
  if (r.virustotal) {
    line("VirusTotal origin report", true);
    line(r.virustotal.message);
    if (r.virustotal.counts)
      line(
        Object.entries(r.virustotal.counts)
          .map(([k, v]) => k + " " + v)
          .join("   "),
      );
  }
  if (r.gemini) {
    line("Gemini explanation", true);
    line(r.gemini.text || r.gemini.message);
  }
  line("Next steps", true);
  r.recommendations.forEach((s, i) => line(i + 1 + ". " + s));
  finish();
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count " +
      pages.length +
      " /Kids [" +
      pages.map((_, i) => 3 + i * 3 + " 0 R").join(" ") +
      "] >>",
  ];
  pages.forEach((bytes, i) => {
    const id = 3 + i * 3,
      op = "q 595 0 0 842 0 0 cm /Im Do Q";
    objects.push(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im " +
        (id + 1) +
        " 0 R >> >> /Contents " +
        (id + 2) +
        " 0 R >>",
      "<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
        bytes.length +
        " >>\nstream\n" +
        bytes +
        "\nendstream",
      "<< /Length " + op.length + " >>\nstream\n" + op + "\nendstream",
    );
  });
  let data = "%PDF-1.4\n",
    xref = "xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n";
  objects.forEach((obj, i) => {
    xref += String(data.length).padStart(10, "0") + " 00000 n \n";
    data += i + 1 + " 0 obj\n" + obj + "\nendobj\n";
  });
  data +=
    xref +
    "trailer\n<< /Size " +
    (objects.length + 1) +
    " /Root 1 0 R >>\nstartxref\n" +
    data.length +
    "\n%%EOF";
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([Uint8Array.from(data, (ch) => ch.charCodeAt(0))], {
      type: "application/pdf",
    }),
  );
  link.download = "CyberShield-" + r.id.slice(0, 8) + ".pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
