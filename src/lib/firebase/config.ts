import { initializeApp, getApps, getApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

/* 공개 페이지(홈 포트폴리오 · 언론 보도 · 문의 저장)가 함께 쓰는 설정 — Firestore 만 연다.
   2026-12-07: 여기서 getAuth · getStorage 까지 부르던 탓에 홈에서도 Firebase 로그인 창(iframe, 약 283KB)이 붙었다.
   로그인은 ./auth (관리자 AuthContext), 파일 올리기는 ./storage (관리자) 에서만 연다. */
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)

export const db = getFirestore(app)
export default app
