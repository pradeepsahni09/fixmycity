// Real SMS OTP Login using Firebase Phone Authentication (India +91 ready)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// 1. Paste your Firebase Web App config from Firebase Console -> Project Settings
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
let confirmationResult = null;

// 2. Send a REAL SMS OTP to a 10-digit Indian mobile number
export async function sendRealSmsOtp(tenDigitPhone, recaptchaContainerId = "recaptcha-container") {
  if (!window.recaptchaVerifier) {
    window.recaptchaVerifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
      size: "invisible"
    });
  }
  const phoneNumber = "+91" + tenDigitPhone.replace(/\D/g, "");
  confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, window.recaptchaVerifier);
  return { sent: true, phoneNumber };
}

// 3. Verify the 6-digit OTP received via SMS
export async function verifyRealSmsOtp(sixDigitOtp) {
  if (!confirmationResult) throw new Error("Please request an OTP first.");
  const credential = await confirmationResult.confirm(sixDigitOtp);
  return credential.user; // Contains user.uid and user.phoneNumber
}

export function logoutUser() {
  return signOut(auth);
}

export function watchAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}
