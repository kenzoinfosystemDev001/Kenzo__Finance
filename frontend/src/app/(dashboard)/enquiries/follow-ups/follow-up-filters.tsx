'use client';

import { DateRangeFilter } from '@/components/date-range-filter';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useTransition } from 'react';
import { SearchSelect } from '@/components/search-select';
import { IconRefresh } from '@/components/icons';
import { searchCustomersAction } from '@/lib/enquiry-actions';
import type { EnquiryAssignee } from '@/lib/types';

const FILTER_KEYS = ['assignedToId', 'customerId', 'dateFrom', 'dateTo'];

/** Follow-up board filters, kept in the URL alongside the selected view. */
export function FollowUpFilters({ assignees, customer }: { assignees: EnquiryAssignee[]; customer: { id: string; name: string } | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const apply = useCallback(
    (changes: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(changes)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      next.delete('page');
      startTransition(() => router.push(`${pathname}?${next.toString()}`));
    },
    [params, pathname, router],
  );

  const customerSearch = useCallback(
    async (term: string) => (await searchCustomersAction(term)).map((c) => ({ id: c.id, label: c.name, detail: c.customerCode })),
    [],
  );

  const view = params.get('view');

  return (
    <div className="card filter-bar p-3" aria-busy={pending}>
      <div>
        <label htmlFor="fu-assigned" className="sr-only">Assigned employee</label>
        <select id="fu-assigned" value={params.get('assignedToId') ?? ''} onChange={(e) => apply({ assignedToId: e.target.value || null })} className="field-input h-10">
          <option value="">All employees</option>
          {assignees.map((a) => <option key={a.id} value={a.id}>{a.fullName}</option>)}
        </select>
      </div>
      <SearchSelect
        label="Customer"
        hideLabel
        compact
        placeholder="All customers"
        search={customerSearch}
        selected={customer ? [{ id: customer.id, label: customer.name }] : []}
        onChange={(next) => apply({ customerId: next[0]?.id ?? null })}
        emptyText="No customers found"
      />
      <DateRangeFilter
        label={view === 'completed' ? 'Follow-up date' : 'Next follow-up'}
        from={params.get('dateFrom')}
        to={params.get('dateTo')}
        onChange={({ from, to }) => apply({ dateFrom: from, dateTo: to })}
      />
      <button
        type="button"
        className="btn-secondary h-10"
        disabled={!FILTER_KEYS.some((k) => params.get(k)) || pending}
        onClick={() => startTransition(() => router.push(view ? `${pathname}?view=${view}` : pathname))}
      >
        <IconRefresh size={16} /> Clear Filters
      </button>
    </div>
  );
}
