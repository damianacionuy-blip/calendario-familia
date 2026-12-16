// Envía los avisos del día a todos los teléfonos registrados.
// Lo ejecuta GitHub Actions todos los días a las 8:00 (hora de Uruguay).
//   - Eventos de HOY            -> "Hoy: ..."
//   - Eventos de dentro de 2 días -> "En 2 días: ..."
// Con PRUEBA=true manda solo una notificación de prueba.

import admin from "firebase-admin";

const ZONA = "America/Montevideo";
const URL_APP = "https://damianacionuy-blip.github.io/calendario-familia/";

// Fecha YYYY-MM-DD en la zona horaria de Uruguay
export const fechaUY = d => new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(d);

export function sumarDias(iso, n) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Mismo criterio que la app: fecha exacta, o anual con mismo día/mes desde su año de inicio
export function eventosDel(eventos, fechaIso) {
  const md = fechaIso.slice(5);
  return eventos
    .filter(e => e.fecha === fechaIso || (e.anual && e.fecha.slice(5) === md && e.fecha <= fechaIso))
    .sort((a, b) => (a.hora || "").localeCompare(b.hora || ""));
}

const diaLindo = iso => {
  const t = new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "numeric", timeZone: "UTC" })
    .format(new Date(iso + "T12:00:00Z"));
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export function armarAvisos(eventos, hoy) {
  const en2 = sumarDias(hoy, 2);
  const linea = (e, extra) => [extra, e.hora ? e.hora + " h" : "todo el día",
    !e.quien || e.quien === "Todos" ? "toda la familia" : e.quien, e.notas].filter(Boolean).join(" · ");
  return [
    ...eventosDel(eventos, hoy).map(e => ({ title: "Hoy: " + e.titulo, body: linea(e), tag: "hoy-" + e.id })),
    ...eventosDel(eventos, en2).map(e => ({ title: "En 2 días: " + e.titulo, body: linea(e, diaLindo(en2)), tag: "en2-" + e.id }))
  ];
}

async function main() {
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
  const db = admin.firestore();
  const hoy = fechaUY(new Date());

  let avisos;
  if (process.env.PRUEBA === "true") {
    avisos = [{ title: "Prueba de aviso 🔔", body: "Si ves esto, los avisos del Calendario Familia funcionan.", tag: "prueba" }];
  } else {
    const eventos = (await db.collection("eventos").get()).docs.map(d => ({ id: d.id, ...d.data() }));
    avisos = armarAvisos(eventos, hoy);
  }
  console.log(`Hoy (${ZONA}): ${hoy} — avisos a enviar: ${avisos.length}`);
  avisos.forEach(a => console.log("  •", a.title, "|", a.body));
  if (!avisos.length) return;

  const tokensSnap = await db.collection("tokens").get();
  console.log(`Teléfonos registrados: ${tokensSnap.size}`);
  if (!tokensSnap.size) return;

  const mensajes = [];
  for (const t of tokensSnap.docs) for (const a of avisos) {
    mensajes.push({
      token: t.id,
      data: { title: a.title, body: a.body, tag: a.tag, url: URL_APP },
      webpush: { headers: { Urgency: "high", TTL: "43200" } }
    });
  }

  let ok = 0, fallas = 0;
  const vencidos = new Set();
  for (let i = 0; i < mensajes.length; i += 500) {
    const lote = mensajes.slice(i, i + 500);
    const r = await admin.messaging().sendEach(lote);
    r.responses.forEach((res, j) => {
      if (res.success) { ok++; return; }
      fallas++;
      const code = res.error && res.error.code;
      console.log("  ✗", code);
      if (code === "messaging/registration-token-not-registered" || code === "messaging/invalid-registration-token")
        vencidos.add(lote[j].token);
    });
  }
  for (const tok of vencidos) await db.collection("tokens").doc(tok).delete();
  console.log(`Enviados: ${ok} · Fallidos: ${fallas} · Teléfonos dados de baja: ${vencidos.size}`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  main().catch(e => { console.error(e); process.exit(1); });
}
