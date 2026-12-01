'use client';

import { useMemo, useState } from 'react';
import { getApiError } from '@/lib/api';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import { useCustomers } from '@/hooks/useCustomers';
import { useAuthStore } from '@/stores/authStore';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';
import { useClinicAppointmentAction, useClinicAppointments, useClinicAvailability, useClinicPractitioners, useCreateClinicAppointment, useSaveClinicAvailability, usePreviewFollowUpRepair, useRepairFollowUp, FollowUpRepairPreview } from '@/hooks/useIndustry';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function ClinicAppointmentsPage() {
  const { user, hasPermission } = useAuthStore();
  const { timezone, formatDate, toLocalInput, toUtc } = useWorkspaceFormat();
  const me = user?.id || user?._id || '';
  const canCreate = hasPermission('appointment.create'); const canUpdate = hasPermission('appointment.update');
  const { data: customers } = useCustomers({ limit: 250 });
  const practitionersQuery = useClinicPractitioners();
  const practitioners = useMemo(() => practitionersQuery.data || (user ? [{ _id: me, firstName: user.firstName, lastName: user.lastName }] : []), [practitionersQuery.data, user, me]);
  const [practitionerId, setPractitionerId] = useState(me);
  const [patientId, setPatientId] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [followUpAt, setFollowUpAt] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [message, setMessage] = useState('');
  const [rescheduleId, setRescheduleId] = useState(''); const [rescheduleStart, setRescheduleStart] = useState(''); const [rescheduleEnd, setRescheduleEnd] = useState('');
  const appointments = useClinicAppointments({ practitionerId, limit: '100' });
  const availability = useClinicAvailability(practitionerId);
  const create = useCreateClinicAppointment();
  const saveAvailability = useSaveClinicAvailability();
  const action = useClinicAppointmentAction();
  const previewRepair = usePreviewFollowUpRepair(); const repair = useRepairFollowUp();
  const [repairPreview, setRepairPreview] = useState<FollowUpRepairPreview | null>(null); const [repairConfirmed, setRepairConfirmed] = useState(false);
  const canRepair = canUpdate && hasPermission('task.view') && hasPermission('task.create');

  const createAppointment = (event: React.FormEvent) => {
    event.preventDefault(); if (create.isPending) return; setMessage('');
    if (!patientId || !practitionerId || !startsAt || !endsAt) { setMessage('Select a patient, practitioner, and appointment time.'); return; }
    try {create.mutate({ patientId, practitionerId, startsAt: toUtc(startsAt), endsAt: toUtc(endsAt), timeZone: timezone, followUpAt: followUpAt ? toUtc(followUpAt) : undefined }, { onSuccess: () => { setPatientId(''); setStartsAt(''); setEndsAt(''); setFollowUpAt(''); setMessage('Appointment booked.'); }, onError: (error) => setMessage(getApiError(error).message) });} catch(error) {setMessage(error instanceof Error ? error.message : 'Check the appointment dates');}
  };

  return <DashboardLayout><main className="mx-auto max-w-6xl space-y-6">
    {!canCreate && message && <p role="status" className="text-sm">{message}</p>}
    <header><p className="text-sm text-muted-foreground">Appointment administration</p><h1 className="text-2xl font-semibold text-foreground">Appointments</h1><p className="mt-1 text-sm text-muted-foreground">Scheduling only. Rescheduling moves the follow-up by the same delay after the appointment ends. Cancelling stops unfinished follow-up reminders. This area does not store clinical records.</p></header>
    <section className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
      {canCreate && <form onSubmit={createAppointment} className="space-y-4 rounded-xl border border-border bg-card p-5">
        <h2 className="font-semibold text-card-foreground">Book an appointment</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm">Patient<select required value={patientId} onChange={(e) => setPatientId(e.target.value)} className="h-10 w-full rounded border border-input bg-background px-3"><option value="">Choose a patient</option>{customers?.items.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>
          <label className="space-y-1 text-sm">Practitioner<select required value={practitionerId} onChange={(e) => setPractitionerId(e.target.value)} className="h-10 w-full rounded border border-input bg-background px-3">{practitioners.map((p) => <option key={p._id} value={p._id}>{p.firstName} {p.lastName || ''}</option>)}</select></label>
          <label className="space-y-1 text-sm">Starts<input required type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="h-10 w-full rounded border border-input bg-background px-3" /></label>
          <label className="space-y-1 text-sm">Ends<input required type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className="h-10 w-full rounded border border-input bg-background px-3" /></label>
          <label className="space-y-1 text-sm">Visit follow-up reminder (optional)<input type="datetime-local" value={followUpAt} onChange={(e) => setFollowUpAt(e.target.value)} className="h-10 w-full rounded border border-input bg-background px-3" /></label>
        </div>
        {message && <p role="status" className="text-sm text-foreground">{message}</p>}
        <div className="flex justify-end"><Button type="submit" disabled={create.isPending} isLoading={create.isPending}>Book appointment</Button></div>
      </form>}
      {canUpdate && <form onSubmit={(e) => { e.preventDefault(); saveAvailability.mutate({ practitionerId, dayOfWeek, startTime, endTime, timeZone: timezone }, { onSuccess: () => setMessage('Availability saved.'), onError: () => setMessage('Availability could not be saved.') }); }} className="space-y-4 rounded-xl border border-border bg-card p-5">
        <h2 className="font-semibold text-card-foreground">Set weekly availability</h2><p className="text-sm text-muted-foreground">Appointments can only be booked inside an active availability window. One window per weekday.</p>
        <label className="space-y-1 text-sm">Practitioner<select required value={practitionerId} onChange={(e) => setPractitionerId(e.target.value)} className="h-10 w-full rounded border border-input bg-background px-3">{practitioners.map((p) => <option key={p._id} value={p._id}>{p.firstName} {p.lastName || ''}</option>)}</select></label>
        <label className="block space-y-1 text-sm">Weekday<select value={dayOfWeek} onChange={(e) => setDayOfWeek(Number(e.target.value))} className="h-10 w-full rounded border border-input bg-background px-3">{DAYS.map((day, index) => <option key={day} value={index}>{day}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-3"><label className="space-y-1 text-sm">From<input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="h-10 w-full rounded border border-input bg-background px-3" /></label><label className="space-y-1 text-sm">Until<input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="h-10 w-full rounded border border-input bg-background px-3" /></label></div>
        <p className="text-xs text-muted-foreground">Timezone: {timezone}</p><div className="flex justify-end"><Button type="submit" variant="outline" disabled={saveAvailability.isPending} isLoading={saveAvailability.isPending}>Save availability</Button></div>
        {availability.isError && <p role="alert" className="text-sm text-danger">Could not load availability.</p>}{availability.data?.map((window) => <p key={window._id} className="text-xs text-muted-foreground">{DAYS[window.dayOfWeek]} · {window.startTime}–{window.endTime} ({window.timeZone})</p>)}
      </form>}
    </section>
    {(previewRepair.isError || repair.isError) && <p role="alert" className="text-sm text-danger">{getApiError(previewRepair.error || repair.error).message}</p>}
    {repairPreview && <section className="space-y-3 rounded-xl border border-warning/30 bg-card p-5"><h2 className="font-semibold">Repair missing follow-up</h2><p className="text-sm text-muted-foreground">{repairPreview.warning}</p><p className="text-sm">New task reminder: {formatDate(repairPreview.followUpAt, true)}</p><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={repairConfirmed} onChange={event => setRepairConfirmed(event.target.checked)} />I reviewed existing tasks and confirm a new follow-up is needed.</label><div className="flex gap-2"><Button disabled={!repairConfirmed || repair.isPending} isLoading={repair.isPending} onClick={() => repair.mutate({id: repairPreview.appointmentId, expectedUpdatedAt: repairPreview.expectedUpdatedAt}, {onSuccess: () => {setRepairPreview(null); setMessage('Follow-up repaired.');}})}>Confirm repair</Button><Button variant="ghost" disabled={repair.isPending} onClick={() => setRepairPreview(null)}>Cancel</Button></div></section>}
    <section className="overflow-hidden rounded-xl border border-border bg-card"><div className="border-b border-border p-4"><h2 className="font-semibold">Upcoming and recent appointments</h2></div>{appointments.isLoading ? <p className="p-5 text-sm text-muted-foreground">Loading appointments…</p> : appointments.isError ? <p role="alert" className="p-5 text-sm text-danger">Appointments could not be loaded.</p> : !appointments.data?.length ? <p className="p-5 text-sm text-muted-foreground">No appointments for this practitioner.</p> : <ul className="divide-y divide-border">{appointments.data.map((appointment) => <li key={appointment._id} className="space-y-3 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium">{appointment.patientId?.name || 'Patient'}</p><p className="text-sm text-muted-foreground">{formatDate(appointment.startsAt, true)} · {appointment.timeZone}</p><p className="text-xs text-muted-foreground">{appointment.status}{appointment.followUpAt ? ` · Follow-up ${formatDate(appointment.followUpAt, true)}` : ''}</p></div>{canUpdate && appointment.status === 'BOOKED' && <div className="flex flex-wrap gap-2">{canRepair && appointment.followUpAt && <Button size="sm" variant="outline" disabled={previewRepair.isPending || repair.isPending} onClick={() => previewRepair.mutate(appointment._id, {onSuccess: preview => {setRepairPreview(preview); setRepairConfirmed(false);}})}>Repair follow-up</Button>}<Button size="sm" variant="outline" disabled={action.isPending} onClick={() => { setRescheduleId(appointment._id); setRescheduleStart(toLocalInput(appointment.startsAt)); setRescheduleEnd(toLocalInput(appointment.endsAt)); }}>Reschedule</Button><Button size="sm" variant="ghost" disabled={action.isPending} onClick={() => action.mutate({ id: appointment._id, action: 'status', payload: { status: 'CANCELLED' } })}>Cancel</Button><Button size="sm" disabled={action.isPending} onClick={() => action.mutate({ id: appointment._id, action: 'status', payload: { status: 'COMPLETED' } })}>Complete</Button></div>}</div>{canUpdate && rescheduleId === appointment._id && <form className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]" onSubmit={(e) => { e.preventDefault(); if (action.isPending) return; try {action.mutate({ id: appointment._id, action: 'reschedule', payload: { startsAt: toUtc(rescheduleStart), endsAt: toUtc(rescheduleEnd), timeZone: timezone } }, { onSuccess: () => setRescheduleId('') });} catch(error) {setMessage(error instanceof Error ? error.message : 'Check the appointment dates');} }}><label className="space-y-1 text-xs">New start<input required type="datetime-local" value={rescheduleStart} onChange={(e) => setRescheduleStart(e.target.value)} className="h-9 w-full rounded border border-input bg-background px-2" /></label><label className="space-y-1 text-xs">New end<input required type="datetime-local" value={rescheduleEnd} onChange={(e) => setRescheduleEnd(e.target.value)} className="h-9 w-full rounded border border-input bg-background px-2" /></label><Button type="submit" size="sm" disabled={action.isPending} isLoading={action.isPending}>Save time</Button><Button type="button" size="sm" variant="ghost" onClick={() => setRescheduleId('')}>Close</Button></form>}</li>)}</ul>}{action.isError && <p role="alert" className="p-4 text-sm text-danger">{getApiError(action.error).message}</p>}</section>
  </main></DashboardLayout>;
}
