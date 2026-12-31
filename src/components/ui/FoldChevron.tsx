import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/* 펼치고 접는 칸의 화살표 — 사이트 전체가 이것 하나를 쓴다 (2026-12-31 사용자: 같은 기능은 같은 모양).
     · 그 자리에서 펼치고 접기 = 이 아래 화살표, 열리면 위를 본다
     · 다른 창 · 화면으로 가기 = 오른쪽 화살표(ChevronRight)
     · ＋ 는 담기 · 늘리기, × 는 닫기에만
   <details className="group"> 안에서는 open 을 넘기지 않아도 돌아간다. */
export function FoldChevron({ open, className }: { open?: boolean; className?: string }) {
  return <ChevronDown data-fold-icon="" aria-hidden="true"
    className={cn('size-4 shrink-0 text-slate-500 transition-transform duration-300 motion-reduce:transition-none', open === undefined ? 'group-open:rotate-180' : open && 'rotate-180', className)} />;
}
