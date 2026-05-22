import { initializeApp }
from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";

import {
  getFirestore,
  collection,
  doc,
  getDocs,
  addDoc,
  query,
  orderBy,
  deleteDoc
}
from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "DIN_API_KEY",
  authDomain: "DIN_DOMAIN",
  projectId: "DIN_PROJECT_ID",
  storageBucket: "DIN_BUCKET",
  messagingSenderId: "DIN_SENDER_ID",
  appId: "DIN_APP_ID",
  measurementId: "DIN_MEASURE_ID"
};

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);

window._db = db;
window._fsCol = collection;
window._fsDoc = doc;
window._fsGetDocs = getDocs;
window._fsAddDoc = addDoc;
window._fsQuery = query;
window._fsOrderBy = orderBy;
window._fsDeleteDoc = deleteDoc;

window.dispatchEvent(new Event('firebase-ready'));