import { useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { useRequestUploadUrl } from '@workspace/api-client-react';
import { useNotify } from '@/hooks/use-notify';
import { toast } from '@/hooks/use-toast';
import { photoUrl } from '@/lib/format';

const LIMIT = 4;
const MAX_BYTES = 10 * 1024 * 1024;

export function PhotoUploader({ photos, onChange, onBusy }: { photos: string[]; onChange: (update: (current: string[]) => string[]) => void; onBusy: (busy: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const { mutateAsync } = useRequestUploadUrl();
  const notify = useNotify();

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = Array.from(event.target.files ?? []);
    event.target.value = '';
    const valid = chosen.filter((file) => file.type.startsWith('image/') && file.size <= MAX_BYTES);
    const files = valid.slice(0, LIMIT - photos.length);
    if (valid.length < chosen.length) toast({ title: 'بعض الملفات لم تُضف', description: 'أضف صورًا فقط، وحجم الواحدة أقل من 10 ميجابايت.' });
    if (!files.length) return;
    setUploading(files.length);
    onBusy(true);
    for (const file of files) {
      try {
        const target = await mutateAsync({ data: { name: file.name, size: file.size, contentType: file.type } });
        const response = await fetch(target.uploadURL, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
        if (!response.ok) throw new Error('upload failed');
        onChange((current) => [...current, target.objectPath].slice(0, LIMIT));
      } catch (error) {
        notify.fail(error);
      }
      setUploading((count) => count - 1);
    }
    onBusy(false);
  };

  return (
    <div>
      <p className="text-sm font-semibold">صور المشكلة <span className="text-xs font-normal text-muted-foreground">اختياري، حتى 4 صور</span></p>
      <div className="mt-2 grid grid-cols-4 gap-2 sm:max-w-md">
        {photos.map((path, index) => (
          <div key={path} className="relative aspect-square overflow-hidden rounded-xl bg-muted">
            <img src={photoUrl(path)} alt={`صورة المشكلة ${index + 1}`} className="size-full object-cover" />
            <button type="button" aria-label={`حذف الصورة ${index + 1}`} onClick={() => onChange((current) => current.filter((item) => item !== path))} className="absolute end-1 top-1 grid size-8 place-items-center rounded-full bg-brand-deep text-primary-foreground" data-testid={`button-remove-photo-${index}`}><X className="size-4" /></button>
          </div>
        ))}
        {Array.from({ length: uploading }, (_, index) => (
          <div key={index} role="status" aria-label="جارٍ رفع الصورة" className="grid aspect-square place-items-center rounded-xl bg-muted"><Loader2 className="animate-spin text-primary" /></div>
        ))}
        {photos.length + uploading < LIMIT && uploading === 0 && (
          <button type="button" onClick={() => input.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-input text-xs font-semibold text-primary hover:border-primary" data-testid="button-add-photo"><ImagePlus aria-hidden className="size-6" /> أضف</button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(event) => void upload(event)} data-testid="input-photos" />
    </div>
  );
}
