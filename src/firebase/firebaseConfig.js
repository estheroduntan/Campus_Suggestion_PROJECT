// src/firebase/firebaseConfig.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCj8laeCh0XK4e1XWf_AYwIjhEqRYeqxiY",
  authDomain: "campus-suggestion-system.firebaseapp.com",
  projectId: "campus-suggestion-system",
  storageBucket: "campus-suggestion-system.appspot.com",
  messagingSenderId: "373680944167",
  appId: "1:373680944167:web:d4757d2ac6d57d9d69ca02"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

export { app, db, auth, storage };