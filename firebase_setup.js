// Firebase Production Integration (Steps 1, 2, 4, 5, 6, 7, 8)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, query, where, doc, updateDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

// Replace with your Firebase Console Web App config
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Step 4: Department Routing Map
export const DEPARTMENT_MAP = {
  "Road Pothole": "Road Department",
  "Garbage": "Sanitation Department",
  "Water Leakage": "Water Department",
  "Broken Street Light": "Electricity Department"
};

// Step 5: Haversine Distance (meters) for Duplicate Complaint Detection
export function distanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000, rad = (d) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
            Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function checkDuplicate(category, lat, lng, radiusMeters = 100) {
  const q = query(collection(db, "complaints"), where("category", "==", category), where("status", "==", "In Progress"));
  const snap = await getDocs(q);
  for (const d of snap.docs) {
    const data = d.data();
    if (distanceMeters(lat, lng, data.lat, data.lng) <= radiusMeters) {
      return { id: d.id, ...data };
    }
  }
  return null;
}

// Steps 2, 4, 6: Upload Before Photo, Route Department, Start SLA Timer
export async function submitComplaint({ userId, category, photoFile, lat, lng, description, slaHours = 48 }) {
  const photoRef = ref(storage, `before_photos/${Date.now()}_${photoFile.name}`);
  await uploadBytes(photoRef, photoFile);
  const beforePhotoUrl = await getDownloadURL(photoRef);

  return await addDoc(collection(db, "complaints"), {
    userId,
    category,
    department: DEPARTMENT_MAP[category] || "General Department",
    description,
    lat,
    lng,
    beforePhotoUrl,
    afterPhotoUrl: "",
    status: "In Progress",
    verifiedByCitizen: false,
    createdAt: serverTimestamp(),
    slaDeadlineMs: Date.now() + slaHours * 3600 * 1000
  });
}

// Step 7: Engineer Uploads After Photo & Updates Status
export async function resolveComplaintByEngineer(ticketId, afterPhotoFile) {
  const afterRef = ref(storage, `after_photos/${ticketId}_${afterPhotoFile.name}`);
  await uploadBytes(afterRef, afterPhotoFile);
  const afterPhotoUrl = await getDownloadURL(afterRef);

  await updateDoc(doc(db, "complaints", ticketId), {
    afterPhotoUrl,
    status: "Resolved",
    resolvedAt: serverTimestamp()
  });
}

// Step 8: Real-Time Verification Notification Listener
export function watchCitizenTicket(ticketId, onResolvedCallback) {
  return onSnapshot(doc(db, "complaints", ticketId), (snap) => {
    const data = snap.data();
    if (data && data.status === "Resolved" && !data.verifiedByCitizen) {
      onResolvedCallback(data);
    }
  });
}
