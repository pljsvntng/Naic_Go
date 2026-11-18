import { StatusChanger } from '@/shared/components/admin/StatusChanger';

import { Link } from 'react-router-dom';
import { useState } from 'react';

import { useApi } from '@/shared/hooks/useApi';

import ResourceManager from '@/shared/components/admin/ResourceManager';
import TerminalEditor from '../components/TerminalEditor';
import OperatorManager from '../components/OperatorManager';
import TerminalImportPanel from '../components/TerminalImportPanel';
import { terminalForm, terminalPayload } from '../utils/terminalForm';
import { Alert } from '@/shared/components/ui/Alert';
import { StatusBadge } from '@/shared/components/ui/StatusBadge';
import { VerificationBadge } from '@/shared/components/ui/VerificationBadge';
import { VehicleTypeChip } from '@/shared/components/ui/VehicleTypeChip';
import { Badge } from '@/shared/components/ui/Badge';
import { formatDate } from '@/shared/utils/format';

export default function AdminTerminals() {
  const opts = useApi('/admin/options');
  const [tab, setTab] = useState('terminals');
  return (
    <div>
    <TerminalImportPanel vehicleTypes={opts.data?.vehicleTypes || []} />
    <nav className="mb-5 flex flex-wrap gap-2" aria-label="Terminal management sections">
      {['terminals','operators'].map((name) => <button key={name} className={tab===name ? 'btn-primary' : 'btn-secondary'} aria-pressed={tab===name} onClick={() => { setTab(name); opts.reload(); }}>{name === 'terminals' ? 'Terminal locations' : 'Transport operators'}</button>)}
    </nav>
    {tab === 'operators' ? <OperatorManager vehicleTypes={opts.data?.vehicleTypes || []} /> :
    <ResourceManager
      title="Terminals" subtitle="Manage terminal records, verified coordinates and supported vehicle types."
      key="terminals" endpoint="/admin/terminals" entityName="terminal" createLabel="Add terminal" searchPlaceholder="Search terminal, TODA, operator, landmark, destination or barangay"
      notice={<Alert tone="info" className="mb-4">Place a map pin to fill coordinates, check similar terminals, and save incomplete records as unverified. A verified terminal needs a documented source and verification date.</Alert>}
      filters={[
        { name: 'status', label: 'Status', options: ['active', 'inactive', 'unknown', 'archived'].map((s) => ({ value: s, label: s })) },
        { name: 'verification', label: 'Verification', options: ['verified', 'unverified', 'needs_review', 'demo'].map((s) => ({ value: s, label: s })) },
        { name:'type',label:'Vehicle',options:[{ value:'bus',label:'Bus' },{ value:'jeepney',label:'Jeepney' },{ value:'tricycle',label:'Tricycle' }] },
        { name:'location',label:'Location',options:[{ value:'missing',label:'Location not confirmed' }] },
        { name:'publication',label:'Directory',options:['draft','published','unpublished'].map((s) => ({ value:s,label:s })) },
      ]}
      columns={[
        { key: 'name', label: 'Terminal', render: (t) => <div>{t.research?.publication_status === 'published' && ['active','unknown'].includes(t.status) && !t.publication_issues?.length ? <Link to={`/terminals/${t.id}`} className="font-semibold hover:text-brand">{t.name}</Link> : <p className="font-semibold">{t.name}</p>}<p className="text-xs text-muted">{t.address}</p><p className="text-xs text-muted">{t.research?.category?.replaceAll('_',' ')} · {t.research?.road_access?.replaceAll('_',' ')}</p>{t.research_entries?.some((e) => e.resolution === 'possible_alias') && <Badge tone="warning">Possible alias held for review</Badge>}</div> },
        { key:'vehicle_type_ids',label:'Vehicles',render:(t) => <div className="flex flex-wrap gap-1">{t.vehicle_type_ids.map((id) => <VehicleTypeChip key={id} type={opts.data?.vehicleTypes?.find((v) => v.id===id)?.code} />)}</div> },
        { key: 'coords', label: 'Coordinates', render: (t) => t.latitude != null && t.longitude != null ? <div><span className="text-xs">{Number(t.latitude).toFixed(5)}, {Number(t.longitude).toFixed(5)}</span><p className="text-xs text-muted">{t.research?.coordinate_status?.replaceAll('_',' ') || 'Evidence needs review'}</p></div> : <Badge tone="warning">Location not confirmed</Badge> },
        { key: 'route_count', label: 'Routes' },
        { key: 'verification_status', label: 'Verification', render: (t) => <div><VerificationBadge status={t.verification_status} /><p className="mt-0.5 text-xs text-muted">{formatDate(t.verified_at)}</p>{t.verified_by_name && <p className="text-xs text-muted">{t.verified_by_name}</p>}</div> },
        { key: 'status', label: 'Status', render: (t) => <StatusBadge status={t.status} /> },
        { key:'publication',label:'Directory',render:(t) => <div><Badge tone={t.research?.publication_status === 'published' ? 'success' : 'warning'}>{t.research?.publication_status === 'published' ? 'Published' : t.research?.publication_status === 'unpublished' ? 'Unpublished' : 'Draft'}</Badge>{t.research?.publication_status === 'published' && t.publication_issues?.length > 0 && <p className="mt-1 text-xs text-warning-700">Hidden publicly: {t.publication_issues.join('; ')}</p>}</div> },
      ]}
      rowActions={(row, reload) => <StatusChanger row={row} endpoint="/admin/terminals" options={['active', 'inactive', 'unknown', 'archived']} onDone={reload} />}
      emptyForm={terminalForm()}
      toForm={terminalForm}
      toPayload={terminalPayload}
      renderEditor={(editor) => <TerminalEditor {...editor} vehicleTypes={opts.data?.vehicleTypes || []} barangays={opts.data?.barangays || []} operators={opts.data?.operators || []} />}
    />
    }
    </div>
  );
}
