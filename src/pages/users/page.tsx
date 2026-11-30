import Button from "@/components/ui/button";
import Page from "@/context/page-context";
import { Trash } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDeleteUser, useUsers } from "./hooks";
import UserDialog from "./components/user-dialog";
import { toast } from "sonner";
import { handleError, dayjs } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { User } from "./types";
import { confirmDialog } from "@/lib/confirm";
import SortableTableHead from "@/components/ui/sortable-table-head";
import { useTableSort } from "@/hooks/useTableSort";

// Roles sort by rank rather than alphabetically.
const ROLE_ORDER: Record<User["role"], number> = { owner: 0, admin: 1, developer: 2 };

const UsersPage = () => {
  const { data, refetch } = useUsers();
  const auth = useAuth();

  const deleteUser = useDeleteUser({
    onSuccess: () => {
      refetch();
      toast.success("User removed!");
    },
    onError: handleError,
  });

  const onRemove = async (user: User) => {
    const ok = await confirmDialog({
      title: `Remove user "${user.username}"?`,
      description: "They will no longer be able to sign in.",
      confirmText: "Remove",
      destructive: true,
    });
    if (ok) {
      deleteUser.mutate(user.id);
    }
  };

  const { sort, sorted, toggle } = useTableSort(data, {
    username: (u: User) => u.username,
    email: (u: User) => u.email,
    role: (u: User) => ROLE_ORDER[u.role],
    buckets: (u: User) => (u.role === "developer" ? u.buckets.length : null),
    created: (u: User) => new Date(u.createdAt),
  });

  // Admins cannot modify owner accounts.
  const canModify = (user: User) => auth.isOwner || user.role !== "owner";

  return (
    <div className="container">
      <Page title="Users" />

      <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
        <p className="flex-1 text-sm text-muted-foreground">
          Manage who can access this instance and what they can do.
        </p>
        <UserDialog />
      </div>

      <Card className="mt-4 md:mt-8">
        <CardContent className="p-4">
          <div className="w-full overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <SortableTableHead sortKey="username" sort={sort} onSort={toggle}>
                    Username
                  </SortableTableHead>
                  <SortableTableHead sortKey="email" sort={sort} onSort={toggle}>
                    Email
                  </SortableTableHead>
                  <SortableTableHead sortKey="role" sort={sort} onSort={toggle}>
                    Role
                  </SortableTableHead>
                  <SortableTableHead sortKey="buckets" sort={sort} onSort={toggle}>
                    Buckets
                  </SortableTableHead>
                  <SortableTableHead sortKey="created" sort={sort} onSort={toggle}>
                    Created
                  </SortableTableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>

              <TableBody>
                {sorted.map((user, idx) => (
                  <TableRow key={user.id}>
                    <TableCell>{idx + 1}</TableCell>
                    <TableCell className="font-medium">
                      {user.username}
                      {user.id === auth.user?.id ? (
                        <span className="text-muted-foreground"> (you)</span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {user.email || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={user.role === "owner" ? "default" : "secondary"}
                        className="capitalize"
                      >
                        {user.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {user.role === "developer" ? user.buckets.length : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {dayjs(user.createdAt).fromNow()}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-row items-center justify-end gap-1">
                        {canModify(user) ? <UserDialog user={user} /> : null}
                        {canModify(user) && user.id !== auth.user?.id ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            icon={Trash}
                            onClick={() => onRemove(user)}
                          />
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UsersPage;
