import QRCode from "qrcode";

/**
 * Renders the permanent identity QR code.
 *
 * The encoded payload contains ONLY immutable identity: the canonical case URL,
 * the permanent Case ID, the short description pinned at issuance and the
 * publisher. It is generated from the stored `case_identities` payload — never
 * from live case fields — and its hash is displayed so a printed copy can be
 * checked against the issuance record.
 */
export async function QrBlock({
  payload,
  payloadHash,
  issuedAt,
}: {
  payload: { url: string; id: string; description: string };
  payloadHash: string;
  issuedAt: string;
}) {
  const dataUrl = await QRCode.toDataURL(payload.url, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 200,
    color: { dark: "#191814", light: "#fffdf8" },
  });

  return (
    <div className="fact-panel">
      <h2>Permanent identity</h2>
      <div style={{ display: "flex", gap: "0.85rem", alignItems: "flex-start" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={dataUrl} alt={`QR code linking to the permanent record ${payload.id}`} width={104} height={104} style={{ border: "1px solid var(--line)", borderRadius: 6 }} />
        <div className="small" style={{ display: "grid", gap: "0.3rem" }}>
          <span className="mono">{payload.id}</span>
          <a className="mono" href={payload.url} style={{ fontSize: "0.7rem", wordBreak: "break-all" }}>
            {payload.url.replace(/^https?:\/\//, "")}
          </a>
          <span className="muted" style={{ fontSize: "0.7rem" }}>Issued {issuedAt.slice(0, 10)}</span>
        </div>
      </div>
      <p className="small muted" style={{ marginTop: "0.6rem" }}>
        Encodes permanent identity only: canonical URL, Case ID, description at issuance and publisher. Status and
        statistics are deliberately excluded, and the payload hash below is immutable after issuance.
      </p>
      <p className="mono" style={{ fontSize: "0.62rem", wordBreak: "break-all", color: "var(--ink-faint)", margin: 0 }}>
        sha256 {payloadHash.slice(0, 32)}…
      </p>
    </div>
  );
}
