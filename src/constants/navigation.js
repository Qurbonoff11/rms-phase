import {
  FiHome,
  FiClipboard,
  FiGrid,
  FiBookOpen,
  FiUsers,
  FiDollarSign,
} from "react-icons/fi";

const item = (path, label, icon) => ({ path, label, icon });
const home = item("", "Bosh sahifa", FiHome);
const orders = item("orders", "Buyurtmalar", FiClipboard);
const tables = item("tables", "Stollar", FiGrid);
const menu = item("menu", "Menyu", FiBookOpen);
const waiters = item("waiters", "Ofitsiantlar", FiUsers);
const finance = item("finance", "Moliya", FiDollarSign);

export const NAVIGATION = {
  admin: [home, orders, tables, menu, waiters, finance],
  waiter: [home, tables, orders, menu],
  cashier: [home, orders],
  owner: [home, waiters, finance],
};

export const STATS = {
  admin: [
    "Bugungi tushum",
    "Jami buyurtmalar",
    "Band stollar",
    "Mavjud taomlar",
    "Ofitsiantlar",
    "Kutilayotgan to‘lovlar",
  ],
  waiter: [
    "Mening stollarim",
    "Faol buyurtmalar",
    "Yakunlangan buyurtmalar",
    "Komissiya foizi",
  ],
  cashier: [
    "Kutilayotgan to‘lovlar",
    "Bugun qabul qilingan",
    "Yopilgan stollar",
  ],
  owner: [
    "Bugungi tushum",
    "Kechagi tushum",
    "Oylik tushum",
    "O‘rtacha chek",
    "Komissiyalar",
    "Sof tushum",
  ],
};
