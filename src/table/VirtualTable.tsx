import { flexRender, getCoreRowModel, getSortedRowModel, useReactTable, type SortingState } from '@tanstack/react-table'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useEffect, useRef, useState } from 'react'
import type { Tender } from '../data/types.ts'
import { columns } from './columns.ts'

/** Fixed row height: the virtualizer can compute every row's position without measuring. */
export const ROW_HEIGHT = 36
const OVERSCAN = 10

const gridTemplate = columns.map((c) => c.meta?.width ?? '1fr').join(' ')

/**
 * Only the rows near the viewport are in the DOM. The inner div is as tall as
 * all rows together, so the scrollbar is the right size; each rendered row is
 * positioned absolutely at its place in that tall div.
 */
export function VirtualTable({ tenders, total }: { tenders: Tender[]; total: number }) {
  const [sorting, setSorting] = useState<SortingState>([])
  const table = useReactTable({
    data: tenders,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })
  const rows = table.getRowModel().rows

  const scrollRef = useRef<HTMLDivElement>(null)
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: OVERSCAN,
  })

  // A new result set or a new sort order starts at the top.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [tenders, sorting])

  return (
    <div>
      <p className="mb-2 text-sm text-slate-600" data-testid="row-count">
        {rows.length.toLocaleString()} of {total.toLocaleString()} tenders
      </p>
      <div ref={scrollRef} className="h-[70vh] overflow-auto rounded border border-slate-300" data-testid="scroller">
        <div role="table" aria-rowcount={rows.length + 1} className="min-w-[960px]">
          <div role="rowgroup" className="sticky top-0 z-10 bg-slate-100">
            {table.getHeaderGroups().map((group) => (
              <div key={group.id} role="row" className="grid text-left text-sm font-semibold" style={{ gridTemplateColumns: gridTemplate, height: ROW_HEIGHT }}>
                {group.headers.map((h) => {
                  const dir = h.column.getIsSorted()
                  return (
                    <div
                      key={h.id}
                      role="columnheader"
                      aria-sort={dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none'}
                      className={`flex items-center px-2 ${h.column.columnDef.meta?.align === 'right' ? 'justify-end' : ''}`}
                    >
                      <button type="button" data-testid={`sort-${h.column.id}`} className="flex items-center gap-1 whitespace-nowrap font-semibold" onClick={h.column.getToggleSortingHandler()}>
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        <span aria-hidden className="w-3 text-xs">{dir === 'asc' ? '▲' : dir === 'desc' ? '▼' : ''}</span>
                      </button>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
          <div role="rowgroup" className="relative" style={{ height: virtualizer.getTotalSize() }}>
            {virtualizer.getVirtualItems().map((item) => {
              const row = rows[item.index]
              return (
                <div
                  key={row.id}
                  role="row"
                  data-row
                  aria-rowindex={item.index + 2}
                  className="absolute left-0 grid w-full border-t border-slate-200 text-sm"
                  style={{ gridTemplateColumns: gridTemplate, height: ROW_HEIGHT, transform: `translateY(${item.start}px)` }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <div
                      key={cell.id}
                      role="cell"
                      className={`flex items-center truncate px-2 ${cell.column.columnDef.meta?.align === 'right' ? 'justify-end tabular-nums' : ''}`}
                      title={cell.column.id === 'title' ? String(cell.getValue()) : undefined}
                    >
                      <span className="truncate">{flexRender(cell.column.columnDef.cell, cell.getContext())}</span>
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
