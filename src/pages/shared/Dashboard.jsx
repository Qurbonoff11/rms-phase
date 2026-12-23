import StatCard from '../../components/dashboard/StatCard';
import Section from '../../components/dashboard/Section';
import CategoryStrip from '../../components/menu/CategoryStrip';
import ProductCard from '../../components/menu/ProductCard';
import OrderTable from '../../components/orders/OrderTable';
import OrderPanel from '../../components/orders/OrderPanel';
import { STATS, NAVIGATION } from '../../constants/navigation';
import { HOME_BY_ROLE } from '../../constants/roles';

// Real data arrives from Supabase in Phases 4–6; no sample records.
const categories = [];
const products = [];
const orders = [];

export default function Dashboard({ section }) {
  const linkTo = (path) => NAVIGATION[section].some((i) => i.path === path) && `${HOME_BY_ROLE[section]}/${path}`;
  const hasMenu = section === 'admin' || section === 'waiter';
  const hasPanel = section !== 'owner';

  return (
    <div className={hasPanel ? 'grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]' : ''}>
      <div className="min-w-0">
        <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 lg:grid-cols-3">
          {STATS[section].map((label) => <StatCard key={label} label={label} />)}
        </div>
        {hasMenu && (
          <>
            <Section title="Kategoriyalar" hint="Menyu bo‘limlari" to={linkTo('menu')}>
              <CategoryStrip categories={categories} />
            </Section>
            <Section title="Ommabop taomlar" hint="Eng ko‘p sotilganlar" to={linkTo('menu')}>
              {!products.length && <p className="text-sm text-muted">Hozircha taom yo‘q.</p>}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                {products.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </Section>
          </>
        )}
        {section !== 'owner' && (
          <Section title="Buyurtmalar" hint="So‘nggi buyurtmalar" to={linkTo('orders')}>
            <OrderTable orders={orders} />
          </Section>
        )}
      </div>
      {hasPanel && <OrderPanel />}
    </div>
  );
}
