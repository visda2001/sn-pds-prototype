import express from "express";
import cors from "cors";
import { nanoid } from "nanoid";

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

const prescriptions = new Map(); // code -> ordonnance

// 👨‍⚕️ Créer une ordonnance (médecin)
app.post("/api/prescriptions", (req, res) => {
  const { doctorName, patientName, nationalId, items, notes } = req.body || {};
  if (!doctorName || !patientName || !nationalId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Champs requis manquants" });
  }

  const code = "RX-" + nanoid(10).toUpperCase();
  const ordonnance = {
    code,
    createdAt: new Date().toISOString(),
    doctorName,
    patientName,
    nationalId,
    items,
    notes: notes || "",
    status: "NEW",
    dispensedAt: null,
    pharmacy: null
  };

  prescriptions.set(code, ordonnance);
  res.json({ ok: true, code, qrPayload: `sn-pds://prescription/${code}`, ordonnance });
});

// 💊 Vérifier une ordonnance
app.get("/api/prescriptions/:code", (req, res) => {
  const ordonnance = prescriptions.get(req.params.code);
  if (!ordonnance) return res.status(404).json({ error: "Ordonnance introuvable" });
  res.json({ ok: true, ordonnance });
});

// 🏥 Marquer comme délivrée
app.post("/api/dispense/:code", (req, res) => {
  const { pharmacyName } = req.body || {};
  const ordonnance = prescriptions.get(req.params.code);
  if (!ordonnance) return res.status(404).json({ error: "Ordonnance introuvable" });
  if (ordonnance.status === "DISPENSED") return res.status(409).json({ error: "Déjà délivrée" });

  ordonnance.status = "DISPENSED";
  ordonnance.dispensedAt = new Date().toISOString();
  ordonnance.pharmacy = pharmacyName || "Pharmacie inconnue";
  prescriptions.set(req.params.code, ordonnance);
  res.json({ ok: true, ordonnance });
});

// 💼 Vue assurance
app.get("/api/insurance/:code", (req, res) => {
  const ordonnance = prescriptions.get(req.params.code);
  if (!ordonnance) return res.status(404).json({ error: "Ordonnance introuvable" });
  res.json({ ok: true, claim: ordonnance });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`SN-PDS en cours sur http://localhost:${PORT}`));
