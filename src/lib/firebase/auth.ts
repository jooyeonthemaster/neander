import { getAuth } from 'firebase/auth'
import app from './config'

/** 관리자 로그인 전용 — 공개 페이지에서 불러오지 않는다 (config.ts 설명 참고) */
export const auth = getAuth(app)
