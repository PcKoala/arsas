import React, { useCallback, useEffect, useState } from 'react';
import { useArsas } from '../../context/ArsasContext';
import * as api from '../../data/api';
import type { AppUser, UserRole } from '../../types/arsas';
import { formatDate } from '../../utils/formatters';
import { Badge, Button, EmptyState, TableWrap, inputClass, tdClass, thClass } from '../ui';

const ROLE_OPTIONS: Array<{ value: UserRole | ''; label: string }> = [
  { value: '', label: 'None' },
  { value: 'Viewer', label: 'Viewer' },
  { value: 'Operator', label: 'Operator' },
  { value: 'Admin', label: 'Admin' },
];

/** Settings → Users (Admin only): every account, waiting ones first, with a role picker. */
export const UsersTab: React.FC = () => {
  const { currentUser, addToast } = useArsas();
  const [users, setUsers] = useState<AppUser[] | null>(null);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setUsers(await api.getUsers());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const changeRole = async (user: AppUser, role: UserRole | null) => {
    setSavingId(user.id);
    try {
      await api.setUserRole(user.id, role);
      setUsers((prev) => prev?.map((u) => (u.id === user.id ? { ...u, role } : u)) ?? prev);
      addToast({
        title: 'Role updated',
        description: `${user.fullName || user.email}: ${role ?? 'no access'}`,
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Could not change the role',
        description: err instanceof Error ? err.message : String(err),
        variant: 'warning',
      });
    } finally {
      setSavingId(null);
    }
  };

  if (error) {
    return (
      <EmptyState
        title="Couldn't load the users"
        description={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    );
  }
  if (!users) return <p className="text-sm text-slate-600">Loading users…</p>;

  const waiting = users.filter((u) => u.role === null).length;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        New accounts have no role and see no data until you give them one.
        {waiting > 0 && (
          <>
            {' '}
            <span className="font-medium text-slate-900">
              {waiting} {waiting === 1 ? 'account is' : 'accounts are'} waiting for access.
            </span>
          </>
        )}
      </p>
      <TableWrap>
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            <th className={thClass}>Name</th>
            <th className={thClass}>Email</th>
            <th className={thClass}>Role</th>
            <th className={thClass}>Signed up</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {users.map((u) => {
            const isSelf = u.id === currentUser.id;
            return (
              <tr key={u.id}>
                <td className={`${tdClass} font-medium text-slate-900`}>
                  {u.fullName || '—'}
                  {u.role === null && (
                    <Badge className="ml-2 border-amber-200 bg-amber-50 text-amber-800">Waiting for access</Badge>
                  )}
                </td>
                <td className={tdClass}>{u.email ?? '—'}</td>
                <td className={tdClass}>
                  <select
                    aria-label={`Role of ${u.fullName || u.email || 'this user'}`}
                    value={u.role ?? ''}
                    disabled={isSelf || savingId === u.id}
                    onChange={(e) => void changeRole(u, (e.target.value || null) as UserRole | null)}
                    className={`${inputClass} w-36`}
                  >
                    {ROLE_OPTIONS.map((o) => (
                      <option key={o.label} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  {isSelf && <p className="mt-1 text-xs text-slate-500">You can't change your own role.</p>}
                </td>
                <td className={`${tdClass} whitespace-nowrap`}>{formatDate(u.createdAt)}</td>
              </tr>
            );
          })}
        </tbody>
      </TableWrap>
    </div>
  );
};
