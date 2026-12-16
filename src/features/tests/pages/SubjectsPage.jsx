import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Plus } from 'lucide-react'
import { TestBankDeleteDialog } from '@/features/tests/components/TestBankDeleteDialog'
import { QuestionLinkMultiSelect } from '@/features/tests/components/QuestionLinkMultiSelect'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@/components/ui/modal'
import {
  DataTable,
  DataTableActionsHeader,
  DataTableContent,
  DataTablePagination,
  DataTableRowActions,
  DataTableToolbar,
} from '@/components/ui/data-table'
import { usePaginatedRows } from '@/hooks/use-paginated-rows'
import { useOpenEditFromSearchParam } from '@/hooks/use-open-edit-from-search-param'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  createTestSubject,
  deleteTestSubject,
  fetchTestBoards,
  fetchTestSubjects,
  fetchTestSuites,
  updateTestSubject,
} from '@/features/tests/api/tests-api'
import { handleApiError } from '@/lib/http/api-error'
import { notifyError, notifySuccess } from '@/lib/notifications'

const qk = ['tests', 'subjects']
const qkBoards = ['tests', 'boards']
const qkSuites = ['tests', 'suites']

function emptyForm() {
  return {
    name: '',
    description: '',
    passPercent: '60',
    boardUuids: [],
    suiteUuids: [],
  }
}

function namesList(rows, fallback = '—') {
  if (!Array.isArray(rows) || rows.length === 0) return fallback
  return rows.map((row) => row.code || row.name || row.slug).filter(Boolean).join(', ')
}

export default function TestsSubjectsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [dialog, setDialog] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(/** @type {{ uuid: string, label: string } | null} */ (null))
  const [form, setForm] = useState(emptyForm)

  const { data = [], isLoading, isError, error } = useQuery({
    queryKey: qk,
    queryFn: fetchTestSubjects,
    enabled: true,
  })
  const { data: boards = [] } = useQuery({
    queryKey: qkBoards,
    queryFn: fetchTestBoards,
  })
  const { data: suites = [] } = useQuery({
    queryKey: qkSuites,
    queryFn: () => fetchTestSuites(),
  })

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return data
    return data.filter((s) => {
      const boardText = (s.boards ?? []).map((b) => `${b.code} ${b.name}`).join(' ')
      const suiteText = (s.suites ?? []).map((u) => `${u.slug} ${u.name}`).join(' ')
      return (
        s.name.toLowerCase().includes(q) ||
        (s.description ?? '').toLowerCase().includes(q) ||
        boardText.toLowerCase().includes(q) ||
        suiteText.toLowerCase().includes(q)
      )
    })
  }, [data, search])

  const { paginatedRows, paginationProps, resetPage } = usePaginatedRows(filteredRows)

  const createMu = useMutation({
    mutationFn: () =>
      createTestSubject({
        name: form.name.trim(),
        description: form.description.trim() || null,
        passPercent: Number(form.passPercent) || 60,
        boardUuids: form.boardUuids,
        suiteUuids: form.suiteUuids,
      }),
    onSuccess: () => {
      notifySuccess('Subject created')
      void queryClient.invalidateQueries({ queryKey: qk })
      setDialog(null)
    },
    onError: (err) => {
      const { message } = handleApiError(err, 'Unable to create subject')
      notifyError(message)
    },
  })

  const updateMu = useMutation({
    mutationFn: () =>
      updateTestSubject(dialog.uuid, {
        name: form.name.trim(),
        description: form.description.trim() || null,
        passPercent: Number(form.passPercent) || 60,
        boardUuids: form.boardUuids,
        suiteUuids: form.suiteUuids,
      }),
    onSuccess: () => {
      notifySuccess('Subject updated')
      void queryClient.invalidateQueries({ queryKey: qk })
      setDialog(null)
    },
    onError: (err) => {
      const { message } = handleApiError(err, 'Unable to update subject')
      notifyError(message)
    },
  })

  const deleteMu = useMutation({
    mutationFn: (uuid) => deleteTestSubject(uuid),
    onSuccess: () => {
      notifySuccess('Subject deleted')
      void queryClient.invalidateQueries({ queryKey: qk })
      setDeleteTarget(null)
    },
    onError: (err) => {
      const { message } = handleApiError(err, 'Unable to delete subject')
      notifyError(message)
    },
  })

  function openCreate() {
    setForm(emptyForm())
    setDialog({ mode: 'create' })
  }

  function openEdit(row) {
    setForm({
      name: row.name,
      description: row.description ?? '',
      passPercent: String(row.passPercent ?? 60),
      boardUuids: (row.boards ?? []).map((b) => b.uuid),
      suiteUuids: (row.suites ?? []).map((s) => s.uuid),
    })
    setDialog({ mode: 'edit', uuid: row.uuid })
  }

  useOpenEditFromSearchParam(data, openEdit)

  function submit(e) {
    e.preventDefault()
    if (dialog?.mode === 'create') createMu.mutate()
    else if (dialog?.mode === 'edit') updateMu.mutate()
  }

  const saving = createMu.isPending || updateMu.isPending

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-4">
          <CardTitle>Subjects</CardTitle>
          <CardDescription>
            Curriculum subjects for the test bank. Assign boards and licenses, and set the pass mark
            used in student analytics and study reports.
          </CardDescription>
        </CardHeader>
        <DataTable>
          <DataTableToolbar
            searchValue={search}
            onSearchChange={(value) => {
              setSearch(value)
              resetPage()
            }}
          >
            <Button type="button" size="sm" onClick={openCreate}>
              <Plus className="size-4" aria-hidden />
              Add subject
            </Button>
          </DataTableToolbar>
          <DataTableContent>
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
              </div>
            ) : isError ? (
              <p className="p-6 text-sm text-destructive">
                {error?.message ?? 'Unable to load subjects'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Name</th>
                      <th className="px-4 py-3 font-medium">Boards</th>
                      <th className="px-4 py-3 font-medium">Licenses</th>
                      <th className="px-4 py-3 font-medium">Pass mark</th>
                      <th className="px-4 py-3 font-medium">Questions</th>
                      <DataTableActionsHeader />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                          {data.length === 0
                            ? 'No subjects yet.'
                            : 'No results match your search.'}
                        </td>
                      </tr>
                    ) : (
                      paginatedRows.map((row) => (
                        <tr key={row.uuid} className="border-b border-border/60 last:border-0">
                          <td className="px-4 py-3">{row.name}</td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {namesList(row.boards)}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {namesList(row.suites)}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {typeof row.passPercent === 'number' ? `${row.passPercent}%` : '60%'}
                          </td>
                          <td className="px-4 py-3">{row.questionCount ?? '—'}</td>
                          <DataTableRowActions
                            rowId={row.uuid}
                            disabled={deleteMu.isPending}
                            items={[
                              {
                                label: 'Edit',
                                onClick: () => openEdit(row),
                              },
                              {
                                label: 'Delete',
                                destructive: true,
                                disabled: deleteMu.isPending,
                                onClick: () =>
                                  setDeleteTarget({ uuid: row.uuid, label: row.name, row }),
                              },
                            ]}
                          />
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </DataTableContent>
          {!isLoading && !isError ? <DataTablePagination {...paginationProps} /> : null}
        </DataTable>
      </Card>

      {dialog ? (
        <Modal
          open
          onClose={() => setDialog(null)}
          size="md"
          closeDisabled={saving}
          aria-labelledby="subject-dialog-title"
        >
          <ModalHeader
            title={dialog.mode === 'create' ? 'New subject' : 'Edit subject'}
            description="Display name, boards, licenses, pass mark, and optional description."
            titleId="subject-dialog-title"
            onClose={() => setDialog(null)}
            closeDisabled={saving}
          />
          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            <ModalBody className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="sub-name">Name</Label>
                <Input
                  id="sub-name"
                  value={form.name}
                  onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                  disabled={saving}
                  required
                />
              </div>
              <QuestionLinkMultiSelect
                label="Boards"
                emptyLabel="No boards yet"
                options={boards.map((b) => ({
                  uuid: b.uuid,
                  label: b.code ? `${b.code} · ${b.name}` : b.name,
                }))}
                selected={form.boardUuids}
                disabled={saving}
                onChange={(boardUuids) => setForm((s) => ({ ...s, boardUuids }))}
              />
              <QuestionLinkMultiSelect
                label="Licenses"
                emptyLabel="No licenses yet"
                options={suites.map((s) => ({
                  uuid: s.uuid,
                  label: s.slug ? `${s.name} (${s.slug})` : s.name,
                }))}
                selected={form.suiteUuids}
                disabled={saving}
                onChange={(suiteUuids) => setForm((s) => ({ ...s, suiteUuids }))}
              />
              <div className="space-y-2">
                <Label htmlFor="sub-pass">Pass mark (%)</Label>
                <Input
                  id="sub-pass"
                  type="number"
                  min={1}
                  max={100}
                  inputMode="numeric"
                  value={form.passPercent}
                  onChange={(e) => setForm((s) => ({ ...s, passPercent: e.target.value }))}
                  disabled={saving}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Used for student subject analytics and study reports.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="sub-desc">Description</Label>
                <Input
                  id="sub-desc"
                  value={form.description}
                  onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
                  disabled={saving}
                />
              </div>
            </ModalBody>
            <ModalFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialog(null)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
                Save
              </Button>
            </ModalFooter>
          </form>
        </Modal>
      ) : null}

      <TestBankDeleteDialog
        entityType="subject"
        title="Delete subject?"
        deleteTarget={deleteTarget}
        deletePending={deleteMu.isPending}
        onClose={() => setDeleteTarget(null)}
        onEdit={() => {
          const row = deleteTarget?.row
          setDeleteTarget(null)
          if (row) openEdit(row)
        }}
        onConfirm={() => deleteTarget && deleteMu.mutate(deleteTarget.uuid)}
      />
    </div>
  )
}
