import '@tanstack/react-table'

declare module '@tanstack/react-table' {
  // Column width and alignment, read by VirtualTable.
  interface ColumnMeta<TData, TValue> {
    width?: string
    align?: 'right'
  }
}
