import { Link } from 'react-router-dom';
import { FiChevronRight } from 'react-icons/fi';

export default function Section({ title, hint, to, children }) {
  return (
    <section className="mt-7">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm text-muted">{hint}</p>
        </div>
        {to && (
          <Link to={to} className="flex items-center gap-2 text-sm">
            Barchasi
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-raised"><FiChevronRight aria-hidden /></span>
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
