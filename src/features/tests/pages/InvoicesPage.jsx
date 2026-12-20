import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { DataTablePagination } from '@/components/ui/data-table'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { downloadAdminInvoice, fetchAdminInvoices } from '@/features/tests/api/tests-api'

const qk = ['tests', 'invoices']

function formatMoney(amount, currency) {
  const n = Number(amount)
  if (!Number.isFinite(n)) return '—'
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 2,
    }).format(n)
  } catch {
    return `${currency ?? ''} ${n.toFixed(2)}`.trim()
  }
}

export default function InvoicesPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [downloadingUuid, setDownloadingUuid] = useState('')

  const { data, isLoading, isError, error } = useQuery({
    queryKey: [...qk, search, page, pageSize],
    queryFn: () =>
      fetchAdminInvoices({
        q: search || undefined,
        page,
        pageSize,
      }),
  })

  const rows = useMemo(() => data?.invoices ?? [], [data])
  const pagination = data?.pagination ?? { page: 1, pageSize: 10, total: 0 }

  async function handleDownload(row) {
    setDownloadingUuid(row.uuid)
    try {
      await downloadAdminInvoice(row.uuid, row.invoiceNumber)
    } finally {
      setDownloadingUuid('')
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-4">
          <CardTitle>Invoices</CardTitle>
          <CardDescription>
            SkyPrep tax invoices emailed to students and stored in Azure Data Lake.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="invoice-search">Search</Label>
            <Input
              id="invoice-search"
              placeholder="Invoice number, student, or payment id…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
            </div>
          ) : isError ? (
            <p className="text-sm text-destructive">{error?.message ?? 'Unable to load invoices'}</p>
          ) : (
            <>
              <div className="overflow-x-auto rounded-md border border-border/60">
                <table className="w-full min-w-[960px] text-left text-sm">
                  <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Invoice</th>
                      <th className="px-4 py-3 font-medium">Student</th>
                      <th className="px-4 py-3 font-medium">Description</th>
                      <th className="px-4 py-3 font-medium">Amount</th>
                      <th className="px-4 py-3 font-medium">Emailed</th>
                      <th className="px-4 py-3 font-medium">Stored</th>
                      <th className="px-4 py-3 font-medium">PDF</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                          No invoices found.
                        </td>
                      </tr>
                    ) : (
                      rows.map((row) => (
                        <tr key={row.uuid} className="border-b border-border/60 last:border-0">
                          <td className="px-4 py-3">
                            <div className="font-medium">{row.invoiceNumber}</div>
                            <div className="text-xs text-muted-foreground">
                              {row.issuedAt ? new Date(row.issuedAt).toLocaleString() : '—'}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div>{row.user?.name || '—'}</div>
                            <div className="text-xs text-muted-foreground">{row.user?.email}</div>
                          </td>
                          <td className="px-4 py-3">{row.description}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {formatMoney(row.amount, row.currency)}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {row.emailedAt ? new Date(row.emailedAt).toLocaleString() : 'Pending'}
                          </td>
                          <td className="px-4 py-3 text-xs">{row.stored ? 'Data Lake' : 'Pending'}</td>
                          <td className="px-4 py-3">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={!row.stored || downloadingUuid === row.uuid}
                              onClick={() => handleDownload(row)}
                            >
                              {downloadingUuid === row.uuid ? 'Downloading…' : 'Download'}
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <DataTablePagination
                page={pagination.page}
                pageSize={pagination.pageSize}
                total={pagination.total}
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size)
                  setPage(1)
                }}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
