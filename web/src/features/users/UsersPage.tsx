import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CircleAlert, KeyRound, MoreHorizontal, ShieldCheck, ShieldOff, UserX } from 'lucide-react'
import { toast } from 'sonner'
import type { AuthProvider, User } from '@bardash/shared'
import { PageHeader } from '@/components/layout/PageHeader'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useCreatePasswordLink, useDeleteUser, useUpdateUser, usersQuery } from './api'
import { InviteUserDialog } from './InviteUserDialog'
import { PasswordLinkDialog } from './PasswordLinkDialog'

const providerLabels: Record<AuthProvider, string> = {
  google: 'Google',
  microsoft: 'Microsoft',
  password: 'Password',
}
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function UsersPage({ currentUser }: { currentUser: User }) {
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
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Could not load users</AlertTitle>
          <AlertDescription>{users.error.message}</AlertDescription>
        </Alert>
      ) : (
        <UsersTable users={users.data} currentUser={currentUser} />
      )}
    </>
  )
}

function UsersTable({ users, currentUser }: { users: User[]; currentUser: User }) {
  const updateUser = useUpdateUser()
  const deleteUser = useDeleteUser()
  const createPasswordLink = useCreatePasswordLink()
  // The user we show a password link for
  const [linkUser, setLinkUser] = useState<User | null>(null)
  // The user we ask "are you sure?" about. One dialog for the whole table
  const [userToRemove, setUserToRemove] = useState<User | null>(null)

  function changeRole(user: User) {
    const role = user.role === 'admin' ? 'user' : 'admin'
    updateUser.mutate(
      { id: user.id, role },
      {
        onSuccess: () => toast.success(`${user.name} is now ${role === 'admin' ? 'an admin' : 'a user'}`),
        onError: (error) => toast.error(error.message),
      },
    )
  }

  // Created on click, not when the dialog opens: then there is exactly one link per click
  function showPasswordLink(user: User) {
    setLinkUser(user)
    createPasswordLink.mutate(user.id)
  }

  function closePasswordLink() {
    setLinkUser(null)
    createPasswordLink.reset()
  }

  function removeUser(user: User) {
    deleteUser.mutate(user.id, {
      onSuccess: () => toast.success(`${user.name} can no longer log in`),
      onError: (error) => toast.error(error.message),
    })
  }

  return (
    <>
      {/* The header has the sidebar color, without a hover color.
          overflow-hidden so the colored header follows the rounded corners */}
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
            {users.map((user) => {
              const isYou = user.id === currentUser.id

              return (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">
                    {user.name}
                    {isYou && <span className="ml-2 text-muted-foreground">(you)</span>}
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                      {user.role === 'admin' ? 'Admin' : 'User'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {user.lastProvider ? (
                      providerLabels[user.lastProvider]
                    ) : (
                      <span className="text-muted-foreground">Never</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {user.hasPassword ? 'Set' : <span className="text-muted-foreground">Not set</span>}
                  </TableCell>
                  <TableCell>{dateFormat.format(new Date(user.createdAt))}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={<Button variant="ghost" size="icon" aria-label={`Actions for ${user.name}`} />}
                      >
                        <MoreHorizontal />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => showPasswordLink(user)}>
                          <KeyRound />
                          Create password link
                        </DropdownMenuItem>
                        {/* You cannot change or remove yourself, so nobody locks themselves out by accident */}
                        <DropdownMenuItem disabled={isYou} onClick={() => changeRole(user)}>
                          {user.role === 'admin' ? <ShieldOff /> : <ShieldCheck />}
                          {user.role === 'admin' ? 'Make user' : 'Make admin'}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" disabled={isYou} onClick={() => setUserToRemove(user)}>
                          <UserX />
                          Remove access
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <PasswordLinkDialog
        user={linkUser}
        link={createPasswordLink.data}
        error={createPasswordLink.error}
        onClose={closePasswordLink}
      />

      <AlertDialog open={userToRemove !== null} onOpenChange={(open) => !open && setUserToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {userToRemove?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {userToRemove?.email} can no longer log in. You can invite them again later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => userToRemove && removeUser(userToRemove)}>
              Remove access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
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
