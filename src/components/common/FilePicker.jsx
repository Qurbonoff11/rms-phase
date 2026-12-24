import { useState } from 'react';
import { FiImage } from 'react-icons/fi';

export default function FilePicker({ name, accept }) {
  const [fileName, setFileName] = useState('');
  return (
    <label className="flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-xl border border-dashed border-muted/50 px-4 hover:border-accent focus-within:border-accent">
      <FiImage aria-hidden className="shrink-0 text-accent" />
      <span className="max-w-[12rem] truncate">{fileName || 'Rasm tanlash'}</span>
      <input type="file" name={name} accept={accept} className="sr-only" onChange={(e) => setFileName(e.target.files[0]?.name ?? '')} />
    </label>
  );
}
