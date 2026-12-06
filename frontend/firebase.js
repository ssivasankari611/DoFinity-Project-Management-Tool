
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  // Copy your exact Firebase configuration values here
  apiKey: "AIzaSyBoOs2Db458sU97fYyVpFVYTc4mfe0QOcM",
  authDomain: "dofinity-1bf55.firebaseapp.com",
  projectId: "dofinity-1bf55",
  storageBucket: "dofinity-1bf55.firebasestorage.app",
  messagingSenderId: "783565381975",
  appId: "1:783565381975:web:9743bf41f8efdcdf94de12",
  measurementId: "G-XS9B1W0PF7"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
