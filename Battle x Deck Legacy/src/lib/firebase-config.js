// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCXGnx9Lo7N9S_ehaV93mJtwMcBktAUpOo",
  authDomain: "battle-x-deck-legacy.firebaseapp.com",
  databaseURL: "https://battle-x-deck-legacy-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "battle-x-deck-legacy",
  storageBucket: "battle-x-deck-legacy.firebasestorage.app",
  messagingSenderId: "859221148319",
  appId: "1:859221148319:web:f01ab93deeee7e622a18aa",
  measurementId: "G-MZGGM0R82F"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);