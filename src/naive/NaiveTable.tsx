import { flexRender, getCoreRowModel, getSortedRowModel, useReactTable, type SortingState } from '@tanstack/react-table'
import { useEffect, useRef, useState } from 'react'
import type { Tender } from '../data/types.ts'
import { columns } from '../table/columns.ts'

/**
 * The "before" version. It uses the same columns, filters, sorting and row
 * height as VirtualTable; the only difference is that every row is a real <tr>
 * in the DOM instead of just the ones near the viewport.
 */
export function NaiveTable({ tenders, total }: { tenders: Tender[]; total: number }) {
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
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [tenders, sorting])

  return (
    <div>
      <p className="mb-2 text-sm text-slate-600" data-testid="row-count">
        {rows.length.toLocaleString()} of {total.toLocaleString()} tenders
      </p>
      <div ref={scrollRef} className="h-[70vh] overflow-auto rounded border border-slate-300" data-testid="scroller">
        <table className="w-full min-w-[960px] table-fixed border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-slate-100 text-left">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id} className="h-9">
                {group.headers.map((h) => {
                  const dir = h.column.getIsSorted()
                  const right = h.column.columnDef.meta?.align === 'right'
                  return (
                    <th
                      key={h.id}
                      style={{ width: h.column.columnDef.meta?.width }}
                      aria-sort={dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none'}
                      className={`px-2 ${right ? 'text-right' : ''}`}
                    >
                      <button type="button" data-testid={`sort-${h.column.id}`} className="whitespace-nowrap font-semibold" onClick={h.column.getToggleSortingHandler()}>
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        <span aria-hidden className="inline-block w-3 text-xs">{dir === 'asc' ? '▲' : dir === 'desc' ? '▼' : ''}</span>
                      </button>
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} data-row className="h-9 border-t border-slate-200">
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={`truncate px-2 ${cell.column.columnDef.meta?.align === 'right' ? 'text-right tabular-nums' : ''}`}
                    title={cell.column.id === 'title' ? String(cell.getValue()) : undefined}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
