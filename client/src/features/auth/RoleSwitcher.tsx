import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from './useAuth';
import { Role } from '@/api/types';

const ROLES: Role[] = ['ComplianceManager', 'Auditor', 'Viewer'];

export function RoleSwitcher() {
  const { role, setRole } = useAuth();

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="role-switcher" className="hidden text-sm text-muted-foreground sm:inline">
        Acting as
      </label>
      <Select value={role} onValueChange={(value) => setRole(value as Role)}>
        <SelectTrigger id="role-switcher" className="w-36 sm:w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ROLES.map((r) => (
            <SelectItem key={r} value={r}>
              {r}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
