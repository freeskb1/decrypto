import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getDatabase, Database } from "firebase/database";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let app: FirebaseApp;
let auth: Auth;
let db: Database;

// 한 PC 테스트(/test): 주소에 ?seat=N 이 있으면 이름 붙은 앱을 따로 띄운다.
// 익명 로그인 정보가 앱 이름별로 저장되므로 같은 브라우저의 칸마다 다른 플레이어가 된다.
// 처음 불러온 주소에서 한 번만 읽음 (게임 안에서 페이지를 옮겨도 같은 자리 유지)
export function testSeat(): string | null {
  if (typeof window === "undefined") return null;
  const s = new URLSearchParams(window.location.search).get("seat") || "";
  return /^[1-8]$/.test(s) ? s : null;
}

if (typeof window !== "undefined") {
  const seat = testSeat();
  if (seat) {
    const name = `seat${seat}`;
    app = getApps().find((a) => a.name === name) || initializeApp(firebaseConfig, name);
  } else {
    app = getApps().find((a) => a.name === "[DEFAULT]") || initializeApp(firebaseConfig);
  }
  auth = getAuth(app);
  db = getDatabase(app);
}

export { app, auth, db };
