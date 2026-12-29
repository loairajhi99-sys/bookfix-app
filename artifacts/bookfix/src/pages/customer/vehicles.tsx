import { useState } from 'react';
import { CarFront, Pencil, Plus, Trash2 } from 'lucide-react';
import { useDeleteVehicle, useListVehicles, type Vehicle } from '@workspace/api-client-react';
import { ActionDialog, EmptyState, PageHeader, Plate, QueryView } from '@/components/kit';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { VehicleForm } from '@/components/vehicle-form';
import { useNotify } from '@/hooks/use-notify';

export default function VehiclesPage() {
  const query = useListVehicles();
  const remove = useDeleteVehicle();
  const notify = useNotify();
  const [editing, setEditing] = useState<Vehicle | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Vehicle | null>(null);
  const add = <Button onClick={() => setEditing('new')} data-testid="button-add-vehicle"><Plus aria-hidden /> أضف سيارة</Button>;

  return (
    <>
      <PageHeader title="سياراتي" note="أضفها مرة واحدة واخترها عند كل حجز." action={query.data?.length ? add : undefined} />
      <QueryView query={query} rows={2}>
        {(vehicles) =>
          vehicles.length === 0 ? (
            <EmptyState title="لم تضف سيارة بعد" note="تحتاج الورشة إلى نوع السيارة وسنة الصنع حتى تسعّر بدقة." action={add} />
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {vehicles.map((vehicle) => (
                <li key={vehicle.id} className="flex items-center gap-4 rounded-2xl border bg-card p-4 sm:p-5" data-testid={`card-vehicle-${vehicle.id}`}>
                  <CarFront aria-hidden className="size-10 shrink-0 text-primary" strokeWidth={1.4} />
                  <div className="min-w-0 flex-1">
                    <h2 className="mb-1 font-semibold">{vehicle.make} {vehicle.model} {vehicle.year}</h2>
                    <Plate value={vehicle.plateNumber} />
                  </div>
                  <Button variant="ghost" size="icon" aria-label={`تعديل ${vehicle.make} ${vehicle.model}`} onClick={() => setEditing(vehicle)} data-testid={`button-edit-vehicle-${vehicle.id}`}><Pencil /></Button>
                  <Button variant="ghost" size="icon" className="text-destructive" aria-label={`حذف ${vehicle.make} ${vehicle.model}`} onClick={() => setDeleting(vehicle)} data-testid={`button-delete-vehicle-${vehicle.id}`}><Trash2 /></Button>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent dir="rtl" aria-describedby={undefined}>
          <DialogHeader><DialogTitle>{editing === 'new' ? 'سيارة جديدة' : 'تعديل السيارة'}</DialogTitle></DialogHeader>
          {editing && <VehicleForm vehicle={editing === 'new' ? undefined : editing} onSaved={() => setEditing(null)} onCancel={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
      <ActionDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="حذف السيارة؟"
        description={deleting ? `ستُحذف ${deleting.make} ${deleting.model} من قائمتك.` : undefined}
        submitLabel="احذف السيارة"
        danger
        pending={remove.isPending}
        onSubmit={() =>
          deleting && remove.mutate({ vehicleId: deleting.id }, { onSuccess: () => { notify.done('حُذفت السيارة'); setDeleting(null); }, onError: notify.fail })
        }
      />
    </>
  );
}
