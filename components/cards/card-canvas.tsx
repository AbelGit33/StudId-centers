"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import QRCode from "qrcode";
import type { CardOrientation, CardSettings, CardStudent, CardTemplate } from "@/lib/card-design";
import { cardDisplayName, formatCardDate } from "@/lib/card-design";

type Props = {
  student: CardStudent;
  template: CardTemplate;
  orientation?: CardOrientation;
  side: "front" | "back";
  settings?: CardSettings;
};

export const CardCanvas = forwardRef<HTMLDivElement, Props>(function CardCanvas(
  { student, template, orientation = "landscape", side, settings },
  ref,
) {
  const barcodeRef = useRef<SVGSVGElement>(null);
  const [qrUrl, setQrUrl] = useState("");

  useEffect(() => {
    if (side !== "back" || !barcodeRef.current) return;
    try {
      JsBarcode(barcodeRef.current, student.studentNumber, {
        format: "CODE128",
        width: 1.25,
        height: 54,
        displayValue: true,
        font: "monospace",
        fontSize: 12,
        margin: 0,
        textMargin: 4,
      });
    } catch {
      barcodeRef.current.textContent = "";
    }
  }, [side, student.studentNumber]);

  useEffect(() => {
    if (side !== "back") return;
    let cancelled = false;
    if (!student.verificationUrl) {
      setQrUrl("");
      return;
    }
    void QRCode.toDataURL(student.verificationUrl, { width: 170, margin: 1, errorCorrectionLevel: "M", color: { dark: "#092318", light: "#ffffff" } })
      .then((url) => { if (!cancelled) setQrUrl(url); })
      .catch(() => { if (!cancelled) setQrUrl(""); });
    return () => { cancelled = true; };
  }, [side, student.verificationUrl]);

  const fullName = cardDisplayName(student);
  const templateClass = `card-template-${template}`;
  const orientationClass = `card-${orientation}`;

  if (side === "back") {
    return (
      <div ref={ref} className={`inu-card ${orientationClass} ${templateClass}`} data-card-side="back" aria-label={`Back of student ID card for ${fullName}`}>
        <div className="card-security-grid" />
        <div className="card-back-content">
          <div className="card-back-qr" aria-label="Student verification QR">
            {qrUrl ? (
              // eslint-disable-next-next-line @next/next/no-img-element
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qrUrl} alt={`Verification QR for ${student.studentNumber}`} />
            ) : <span className="grid place-items-center text-[9px] text-muted-foreground">QR unavailable</span>}
          </div>
          <div className="card-back-details">
            <p className="card-back-label">STUDENT VERIFICATION</p>
            <p className="card-back-number">{student.studentNumber}</p>
            <svg ref={barcodeRef} className="card-barcode" aria-label={`Barcode ${student.studentNumber}`} />
            <div className="card-signature-line">
              {settings?.signatureStorageKey ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={settings.signatureStorageKey} alt="" />
              ) : <span />}
              <p>{settings?.signatoryName || "University Registrar"}</p>
              <small>Registrar</small>
            </div>
          </div>
        </div>
        <div className="card-return">
          <strong>If found, please return to Injibara University</strong>
          <span>40 PO Box, Injibara, Ethiopia · +251-(0)58-227-21-11</span>
          <span>injibarauniversity@inu.edu.et</span>
        </div>
      </div>
    );
  }

  return (
    <div ref={ref} className={`inu-card ${orientationClass} ${templateClass}`} data-card-side="front" aria-label={`Front of student ID card for ${fullName}`}>
      <div className="card-glow" />
      <header className="card-header">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="card-logo" src="/inu-light-logo.png" alt="Injibara University" crossOrigin="anonymous" />
        <div>
          <p className="card-university">{settings?.universityName || "INJIBARA UNIVERSITY"}</p>
          <p className="card-university-am">{settings?.universityNameAm || "የኢንጅባራ ዩኒቨርሲቲ"}</p>
        </div>
      </header>
      <div className="card-rule" />
      <div className="card-person">
        <div className="card-photo">
          {student.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={student.photoUrl} alt={fullName} crossOrigin="anonymous" />
          ) : (
            <span>{student.firstName.slice(0, 1)}{student.lastName.slice(0, 1)}</span>
          )}
        </div>
        <div className="card-person-info">
          <p className="card-name">{fullName}</p>
          <p className="card-name-am">{[student.firstNameAm, student.middleNameAm, student.lastNameAm].filter(Boolean).join(" ")}</p>
          <p className="card-id">{student.studentNumber}</p>
          <dl className="card-fields">
            <div><dt>College</dt><dd>{student.college}</dd></div>
            <div><dt>Department</dt><dd>{student.department}</dd></div>
            <div><dt>Program</dt><dd>{student.program}</dd></div>
            <div><dt>Year</dt><dd>Year {student.studyYear}</dd></div>
          </dl>
        </div>
      </div>
      <footer className="card-footer">
        <span><small>ISSUE</small><strong>{formatCardDate(student.issueDate)}</strong></span>
        <span><small>EXPIRES</small><strong>{formatCardDate(student.expiryDate)}</strong></span>
        <b>INU</b>
      </footer>
    </div>
  );
});
