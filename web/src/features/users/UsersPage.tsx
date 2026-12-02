import { useQuery } from '@tanstack/react-query'
import { canImpersonate, type User } from '@bardash/shared'
import { PageHeader } from '@/components/layout/PageHeader'
import { ErrorState } from '@/components/states/ErrorState'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/format'
import { usersQuery } from './api'
import { InviteUserDialog } from './InviteUserDialog'
import { providerLabels } from './labels'
import { LogInAsButton } from './LogInAsButton'
import { RoleBadge } from './RoleBadge'

interface Props {
  currentUser: User
  // Opens the panel of this user (UserPanel), where you can edit them
  onOpen: (id: string) => void
}

export function UsersPage({ currentUser, onOpen }: Props) {
  const users = useQuery(usersQuery)

  return (
    <>
      <PageHeader
        title="Users"
        description="Only people on this list can log in to BarDash."
        actions={<InviteUserDialog />}
      />
      {users.isPending ? (
        <TableSkeleton />
      ) : users.isError ? (
        <ErrorState title="Could not load users" error={users.error} onRetry={() => void users.refetch()} />
      ) : (
        <UsersTable users={users.data} currentUser={currentUser} onOpen={onOpen} />
      )}
    </>
  )
}

function UsersTable({ users, currentUser, onOpen }: Props & { users: User[] }) {
  return (
    // The header has the sidebar color, without a hover color.
    // overflow-hidden so the colored header follows the rounded corners
    <div className="overflow-hidden rounded-xl border">
      <Table>
        <TableHeader className="bg-sidebar">
          <TableRow className="hover:bg-transparent">
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Last login with</TableHead>
            <TableHead>Password</TableHead>
            <TableHead>Added</TableHead>
            <TableHead className="w-12">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            // tabIndex and Enter: so it also works without a mouse
            <TableRow
              key={user.id}
              tabIndex={0}
              className="cursor-pointer"
              onClick={() => onOpen(user.id)}
              onKeyDown={(event) => event.key === 'Enter' && onOpen(user.id)}
            >
              <TableCell className="font-medium">
                {user.name}
                {user.id === currentUser.id && <span className="ml-2 text-muted-foreground">(you)</span>}
              </TableCell>
              <TableCell>{user.email}</TableCell>
              <TableCell>
                <RoleBadge role={user.role} />
              </TableCell>
              <TableCell>
                {user.lastProvider ? (
                  providerLabels[user.lastProvider]
                ) : (
                  <span className="text-muted-foreground">Never</span>
                )}
              </TableCell>
              <TableCell>{user.hasPassword ? 'Set' : <span className="text-muted-foreground">Not set</span>}</TableCell>
              <TableCell>{formatDate(user.createdAt)}</TableCell>
              {/* stopPropagation: a click or Enter on the eye does not open the row too.
                  py-0: the button is taller than the text, and would make only these rows higher */}
              <TableCell
                className="py-0"
                onClick={(event) => event.stopPropagation()}
                onKeyDown={(event) => event.stopPropagation()}
              >
                {canImpersonate(currentUser.role, user.role) && <LogInAsButton user={user} />}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function TableSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading users">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  )
}
