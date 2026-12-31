'use client'

import { useState } from 'react'
import {
  emptyFunnelStats,
  NO_FIRST_TOUCH,
  NO_KEYWORD,
  sortedFunnel,
  type FunnelDimension,
  type FunnelTouch,
  type Summary,
} from '@/lib/analytics/aggregate'
import { formatNumber, formatPercent, share } from './format'
import { FUNNEL_DIMENSION_LABELS, FUNNEL_TOUCH_LABELS, funnelLabel } from './funnel-label'

const LIMIT = 8

function Toggle<T extends string>({ label, options, value, onChange }: {
  label: string
  options: Record<T, string>
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="flex items-center gap-1 rounded-lg bg-gray-100 p-1" role="group" aria-label={label}>
      {(Object.keys(options) as T[]).map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          aria-pressed={value === key}
          className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
            value === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          {options[key]}
        </button>
      ))}
    </div>
  )
}

/** 유입별로 견적 시작 → 견적 요청 → 문의까지 간 방문 수 */
export default function ConversionTable({ summary }: { summary: Summary }) {
  const [dimension, setDimension] = useState<FunnelDimension>('keyword')
  const [touch, setTouch] = useState<FunnelTouch>('last')
  const [expanded, setExpanded] = useState(false)
  const rows = sortedFunnel((summary.funnels ?? emptyFunnelStats())[touch][dimension])
  const visible = expanded ? rows : rows.slice(0, LIMIT)

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Toggle label="무엇별로 볼지" options={FUNNEL_DIMENSION_LABELS} value={dimension} onChange={setDimension} />
        <Toggle label="유입 기준" options={FUNNEL_TOUCH_LABELS} value={touch} onChange={setTouch} />
      </div>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-400">기록 없음</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs text-gray-500">
                <th className="w-2/5 py-2 pr-3 font-medium">{FUNNEL_DIMENSION_LABELS[dimension]}</th>
                <th className="whitespace-nowrap py-2 pl-3 text-right font-medium">세션</th>
                <th className="whitespace-nowrap py-2 pl-3 text-right font-medium" title="온라인 견적 화면을 연 방문">견적 시작</th>
                <th className="whitespace-nowrap py-2 pl-3 text-right font-medium" title="견적 마지막 단계에서 담당자에게 요청을 보낸 방문">견적 요청</th>
                <th className="whitespace-nowrap py-2 pl-3 text-right font-medium" title="문의 폼·견적 요청·가견적서 발급으로 문의함에 접수된 방문">문의</th>
                <th className="whitespace-nowrap py-2 pl-3 text-right font-medium" title="문의한 방문 ÷ 세션">문의 전환율</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {visible.map(([key, stat]) => {
                const { label, meta } = funnelLabel(dimension, key)
                const muted = key === NO_KEYWORD || key === NO_FIRST_TOUCH
                return (
                  <tr key={key} className="border-b border-gray-100 last:border-0">
                    <td className="max-w-0 py-2 pr-3">
                      <div className="flex items-baseline gap-2" title={label}>
                        <span className={`truncate ${muted ? 'text-gray-400' : 'text-gray-800'}`}>{label}</span>
                        {meta && <span className="shrink-0 text-xs text-gray-400">{meta}</span>}
                      </div>
                    </td>
                    <td className="py-2 pl-3 text-right font-semibold text-gray-900">{formatNumber(stat.ss)}</td>
                    <td className="py-2 pl-3 text-right text-gray-700">{formatNumber(stat.view)}</td>
                    <td className="py-2 pl-3 text-right text-gray-700">{formatNumber(stat.request)}</td>
                    <td className={`py-2 pl-3 text-right ${stat.inquiry ? 'font-semibold text-teal-700' : 'text-gray-400'}`}>
                      {formatNumber(stat.inquiry)}
                    </td>
                    <td className="py-2 pl-3 text-right text-gray-700">{formatPercent(share(stat.inquiry, stat.ss))}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > LIMIT && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-3 text-xs font-medium text-blue-600 hover:text-blue-800"
        >
          {expanded ? '접기' : `모두 보기 (${rows.length}개)`}
        </button>
      )}
      {touch === 'first' && summary.funnels?.first.channel[NO_FIRST_TOUCH] && (
        <p className="mt-3 text-xs text-gray-400">
          「{NO_FIRST_TOUCH}」은 첫 방문 유입을 함께 남기기 전에 기록된 재방문입니다.
        </p>
      )}
    </div>
  )
}
