// ============================================================
//  CONFIGURACIÓN — lo único que tenés que editar
// ============================================================

// 1) Pegá acá el objeto que te da Firebase en
//    Configuración del proyecto > Tus apps > App web > firebaseConfig
export const firebaseConfig = {
  apiKey: "AIzaSyALf7IvxEb-Be7MDU4aN9cy5KyyTEYtxqQ",
  authDomain: "calendario-familia-990d5.firebaseapp.com",
  projectId: "calendario-familia-990d5",
  storageBucket: "calendario-familia-990d5.firebasestorage.app",
  messagingSenderId: "150364991493",
  appId: "1:150364991493:web:a164884309fcc311762c6c"
};

// 2) Integrantes de la familia: nombre que se muestra y color.
//    El primero de la lista, "Todos", sirve para eventos de toda la familia.
//    (Quién puede entrar se define en las reglas de Firestore, no acá.)
export const FAMILIA = [
  { nombre: "Todos",  color: "#6b7280" },
  { nombre: "Papá",   color: "#2563eb" },
  { nombre: "Mamá",   color: "#db2777" },
  { nombre: "Rafael", color: "#16a34a" }
];

export const TITULO_APP = "Calendario Familia";

// 3) Clave pública para las notificaciones (Firebase > Cloud Messaging > Certificados push web)
export const VAPID_KEY = "BIcoT1QQ-L4RHMHt8pUq9QKBaemV0KXbubsINMOJFP-UPHxjXrNQ2NCua3Go7LVweZJDn_vHNdeXUT6g9q4--N0";
