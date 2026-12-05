import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDSwj9TOg5uGQeM5MLL_WmgQM0yhpqbV9U",
  authDomain: "modern-calculator-2ee44.firebaseapp.com",
  projectId: "modern-calculator-2ee44",
  storageBucket: "modern-calculator-2ee44.firebasestorage.app",
  messagingSenderId: "1090600957329",
  appId: "1:1090600957329:web:7913da86497529b145d630"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
