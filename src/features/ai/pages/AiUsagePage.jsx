import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { AlertTriangle, Loader2, Sparkles, Timer, Zap } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { DataTablePagination, dataTableSelectClass } from '@/components/ui/data-table'
import { Label } from '@/components/ui/label'
import { fetchAiUsage } from '@/features/ai/api/ai-api'

const FEATURE_OPTIONS = [
  { value: '', label: 'All features' },
  { value: 'question_tutor', label: 'Question tutor' },
  { value: 'attempt_report', label: 'Attempt report' },
  { value: 'completion', label: 'Completion' },
]

const PROVIDER_OPTIONS = [
  { value: '', label: 'All providers' },
  { value: 'azure', label: 'Azure' },
  { value: 'bedrock', label: 'Bedrock' },
  { value: 'openai', label: 'OpenAI' },
]

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'SUCCESS', label: 'Succeeded' },
  { value: 'ERROR', label: 'Failed' },
]

const FEATURE_LABELS = {
  QUESTION_TUTOR: 'Question tutor',
  ATTEMPT_REPORT: 'Attempt report',
  COMPLETION: 'Completion',
}

const PROVIDER_LABELS = {
  AZURE: 'Azure',
  BEDROCK: 'Bedrock',
  OPENAI: 'OpenAI',
}

function formatCount(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '0'
  return new Intl.NumberFormat().format(n)
}

function formatLatency(ms) {
  const n = Number(ms)
  if (!Number.isFinite(n) || n <= 0) return '—'
  if (n < 1000) return `${Math.round(n)} ms`
  return `${(n / 1000).toFixed(1)} s`
}

function formatWhen(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

function labelOf(map, value) {
  if (!value) return '—'
  return map[value] || String(value).replaceAll('_', ' ').toLowerCase()
}

function statusClass(status) {
  if (status === 'SUCCESS') {
    return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
  }
  if (status === 'ERROR') {
    return 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200'
  }
  return 'bg-muted text-muted-foreground'
}

function StatCard({ title, value, detail, icon: Icon }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="size-4 text-muted-foreground" aria-hidden />
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        {detail ? <p className="mt-1 text-xs text-muted-foreground">{detail}</p> : null}
      </CardContent>
    </Card>
  )
}

export default function AiUsagePage() {
  const [provider, setProvider] = useState('')
  const [feature, setFeature] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  const { data, isLoading, isError, error, isFetching } = useQuery({
    queryKey: ['ai-usage', provider, feature, status, page, pageSize],
    queryFn: () =>
      fetchAiUsage({
        provider: provider || undefined,
        feature: feature || undefined,
        status: status || undefined,
        page,
        pageSize,
      }),
    placeholderData: keepPreviousData,
  })

  const totals = data?.totals
  const calls = data?.calls ?? []
  const groups = data?.groups ?? []
  const pagination = data?.pagination ?? { page: 1, pageSize, total: 0 }

  return (
    <div className="min-w-0 space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">AI usage</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Token counts, latency, and errors for each model call. Figures come from the provider
          response.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Calls"
          value={formatCount(totals?.calls)}
          detail={`${formatCount(totals?.successCalls)} succeeded · ${formatCount(totals?.errorCalls)} failed`}
          icon={Sparkles}
        />
        <StatCard
          title="Total tokens"
          value={formatCount(totals?.totalTokens)}
          detail={`${formatCount(totals?.inputTokens)} in · ${formatCount(totals?.outputTokens)} out`}
          icon={Zap}
        />
        <StatCard
          title="Average latency"
          value={formatLatency(totals?.averageLatencyMs)}
          detail="Time until the provider responded"
          icon={Timer}
        />
        <StatCard
          title="Failed calls"
          value={formatCount(totals?.errorCalls)}
          detail="Includes unconfigured and rejected requests"
          icon={AlertTriangle}
        />
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle>Calls</CardTitle>
          <CardDescription>Newest first. Filters apply to the totals above as well.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="ai-provider">Provider</Label>
              <select
                id="ai-provider"
                className={dataTableSelectClass + ' h-10 w-full'}
                value={provider}
                onChange={(event) => {
                  setProvider(event.target.value)
                  setPage(1)
                }}
              >
                {PROVIDER_OPTIONS.map((option) => (
                  <option key={option.value || 'all'} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ai-feature">Feature</Label>
              <select
                id="ai-feature"
                className={dataTableSelectClass + ' h-10 w-full'}
                value={feature}
                onChange={(event) => {
                  setFeature(event.target.value)
                  setPage(1)
                }}
              >
                {FEATURE_OPTIONS.map((option) => (
                  <option key={option.value || 'all'} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ai-status">Status</Label>
              <select
                id="ai-status"
                className={dataTableSelectClass + ' h-10 w-full'}
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value)
                  setPage(1)
                }}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value || 'all'} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
            </div>
          ) : isError ? (
            <p className="text-sm text-destructive">{error?.message ?? 'Unable to load AI usage'}</p>
          ) : (
            <>
              <div className="overflow-x-auto rounded-md border border-border/60">
                <table className="w-full min-w-[960px] text-left text-sm">
                  <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">When</th>
                      <th className="px-4 py-3 font-medium">Feature</th>
                      <th className="px-4 py-3 font-medium">Provider</th>
                      <th className="px-4 py-3 font-medium">Model</th>
                      <th className="px-4 py-3 font-medium">Tokens</th>
                      <th className="px-4 py-3 font-medium">Latency</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">User</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calls.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                          No AI calls recorded for these filters.
                        </td>
                      </tr>
                    ) : (
                      calls.map((row) => (
                        <tr key={row.uuid} className="border-b last:border-0">
                          <td className="whitespace-nowrap px-4 py-3">{formatWhen(row.createdAt)}</td>
                          <td className="px-4 py-3">
                            <div>{labelOf(FEATURE_LABELS, row.feature)}</div>
                            {row.resourceType ? (
                              <div className="text-xs text-muted-foreground">
                                {row.resourceType}
                                {row.resourceId ? ` · ${row.resourceId}` : ''}
                              </div>
                            ) : null}
                          </td>
                          <td className="px-4 py-3">{labelOf(PROVIDER_LABELS, row.provider)}</td>
                          <td className="px-4 py-3">
                            <div className="font-medium">{row.model || '—'}</div>
                            {row.deployment && row.deployment !== row.model ? (
                              <div className="text-xs text-muted-foreground">{row.deployment}</div>
                            ) : null}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                            <div>{formatCount(row.totalTokens)}</div>
                            <div className="text-xs text-muted-foreground">
                              {formatCount(row.inputTokens)} in · {formatCount(row.outputTokens)} out
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                            {formatLatency(row.latencyMs)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${statusClass(row.status)}`}
                            >
                              {row.finishReason === 'cache'
                                ? 'Cached'
                                : row.status === 'SUCCESS'
                                  ? 'Succeeded'
                                  : 'Failed'}
                            </span>
                            {row.errorMessage ? (
                              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                                {row.errorMessage}
                              </p>
                            ) : null}
                          </td>
                          <td className="max-w-[10rem] truncate px-4 py-3 font-mono text-xs">
                            {row.classroomUserUuid || '—'}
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
              {isFetching ? (
                <p className="text-xs text-muted-foreground">Refreshing…</p>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>

      {groups.length > 0 ? (
        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Breakdown</CardTitle>
            <CardDescription>Grouped by provider, model, feature, and status.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-md border border-border/60">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Provider</th>
                    <th className="px-4 py-3 font-medium">Model</th>
                    <th className="px-4 py-3 font-medium">Feature</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Calls</th>
                    <th className="px-4 py-3 font-medium">Tokens</th>
                    <th className="px-4 py-3 font-medium">Avg latency</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map((row) => (
                    <tr
                      key={`${row.provider}-${row.model}-${row.feature}-${row.status}`}
                      className="border-b last:border-0"
                    >
                      <td className="px-4 py-3">{labelOf(PROVIDER_LABELS, row.provider)}</td>
                      <td className="px-4 py-3">{row.model || '—'}</td>
                      <td className="px-4 py-3">{labelOf(FEATURE_LABELS, row.feature)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${statusClass(row.status)}`}
                        >
                          {row.status === 'SUCCESS' ? 'Succeeded' : 'Failed'}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums">{formatCount(row.calls)}</td>
                      <td className="px-4 py-3 tabular-nums">{formatCount(row.totalTokens)}</td>
                      <td className="px-4 py-3 tabular-nums">{formatLatency(row.averageLatencyMs)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
