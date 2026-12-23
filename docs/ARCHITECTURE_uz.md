# Arxitektura

## Jadvallar (UUID kalitlar, pul: numeric(14,2), vaqt: timestamptz)
| Jadval | Asosiy ustunlar va qoidalar |
|---|---|
| profiles | id = auth.users.id, username (takrorlanmas), full_name, role (admin/waiter/owner/cashier), is_active |
| employees | profile_id (takrorlanmas FK), phone, hired_at, commission_rate numeric(5,2) 0–100 |
| restaurant_tables | number (takrorlanmas), seats, status (available/occupied/reserved/waiting_payment), waiter_id |
| menu_categories | name (takrorlanmas), sort_order |
| menu_items | category_id, name, description, price >= 0, image_path, is_available, archived_at |
| menu_availability_logs | item_id, changed_by, reason, unavailable_at, restored_at |
| orders | order_number, table_id, table_number (nusxa), waiter_id, status, payment_status, subtotal, discount, total, completed_at |
| order_items | order_id, menu_item_id, name va unit_price (buyurtma paytidagi nusxa), quantity > 0, note |
| payments | order_id, amount > 0, method, received_by, idempotency_key (takrorlanmas) |
| waiter_commissions | order_id (takrorlanmas), order_number, waiter_id, base_amount, rate, amount, period_month |
| salary_periods (qo'shimcha) | waiter_id + month (takrorlanmas), amount_due, amount_paid <= amount_due, status |
| salary_payments | period_id, amount > 0, paid_by, paid_at, idempotency_key (takrorlanmas) |
| daily_financial_summaries | day (takrorlanmas), revenue, orders_count, commissions |
| audit_logs | actor_id, action, entity, entity_id, old_data, new_data |

## Bog'lanishlar
- profiles 1–1 employees. Bitta ofitsiantda ko'p buyurtma, komissiya va oylik davri bo'ladi.
- menu_categories 1–ko'p menu_items 1–ko'p mavjudlik loglari.
- restaurant_tables 1–ko'p orders; orders 1–ko'p order_items va payments.
- Yakunlangan buyurtma bitta komissiya yozuvi yaratadi, u ofitsiantning oylik davriga qo'shiladi.
- salary_periods 1–ko'p salary_payments.

## O'chirish qoidalari (ON DELETE)
- Buyurtmadan uning mahsulotlari va to'lovlariga: CASCADE (buyurtmalarni faqat tozalash jarayoni o'chiradi).
- Komissiyadan buyurtmaga: SET NULL; yozuv o'z nusxalarini saqlab qoladi.
- Tarixi bor taomlar, xodimlar va stollar: RESTRICT; o'chirish o'rniga arxivlanadi yoki faolsizlantiriladi.

## Indekslar va cheklovlar
- Bir stolda bitta faol buyurtma: UNIQUE (table_id) WHERE status NOT IN ('completed','cancelled').
- orders(waiter_id, created_at), orders(status), order_items(order_id), payments(created_at), waiter_commissions(waiter_id, period_month).

## Biznes mantiq (PostgreSQL funksiyalari, har biri bitta tranzaksiyada)
- create_order / update_order_items: narxlar menu_items jadvalidan olinadi; mavjud bo'lmagan taomlar rad etiladi.
- record_payment: buyurtmani qulflaydi, ortiqcha va takroriy to'lovni to'sadi.
- complete_order: to'liq to'lov talab qiladi; komissiya foizini saqlaydi, komissiya, hisobot va audit yozuvlarini yaratadi.
- set_menu_availability: ofitsiant taomni o'zgartira oladigan yagona yo'l.
- set_commission_rate: admin yoki boshliq; faqat keyin yakunlanadigan buyurtmalarga ta'sir qiladi.
- pay_salary: boshliq yoki admin; davrni qulflaydi va ortiqcha to'lovni to'sadi.
- purge_expired_history (har kuni, pg_cron): 60 kundan eski, faqat to'langan yakunlangan yoki to'lanmagan bekor qilingan buyurtmalarni va shu yoshdagi kunlik hisobotlarni o'chiradi. Komissiyalar, oylik yozuvlari va audit loglari qoladi.

## Kassa
- Ofitsiant "Hisob" tugmasini bosadi, stol waiting_payment holatiga o'tadi.
- Kassir hisobni ko'radi, pulni qabul qiladi, qaytimni hisoblaydi. Chek chiqarilmaydi.
- To'lov usullari (method): cash, card, click, payme, uzum, transfer, other.
- Bitta hisobni bir necha qismga va turli usullarda to'lash mumkin; har bir qism payments jadvalida alohida yoziladi.
- Buyurtma to'liq to'langandagina yopiladi.
- close_order_with_payment bitta tranzaksiyada to'lovni yozadi, buyurtmani yakunlaydi, komissiyani hisoblaydi va stolni bo'shatadi.
- Kassir narxni o'zgartira olmaydi va moliyaviy hisobotlarni ko'rmaydi.

## Xavfsizlik
- Har bir jadvalda RLS. Mijoz tomoni moliyaviy jadvallarga to'g'ridan-to'g'ri yoza olmaydi; funksiyalar rolni tekshiradi.
- Ofitsiant o'z buyurtmalari, komissiyasi va oyligini hamda kerakli stol va menyu ma'lumotlarini ko'radi.
- Hisoblarni faqat admin uchun ishlaydigan Edge Function yaratadi; service role kaliti faqat unda turadi.
- Username bilan kirish: `ali` ichkarida `ali@rms.local` ga aylanadi, shuning uchun username'larni ochiq qidirish kerak bo'lmaydi.

## Tasdiqlanishi kerak bo'lgan taxminlar
1. Komissiya chegirmadan keyingi summadan hisoblanadi.
2. Chegirmani faqat admin beradi.
3. Mijoz to'lovini faqat kassir yoki admin qabul qiladi.
4. Kun va oy Asia/Tashkent vaqti bo'yicha hisoblanadi.

## Bosqichlar
2 Autentifikatsiya, 3 Interfeys, 4 Baza va RLS, 5 Admin, 6 Ofitsiant va Kassa, 7 Boshliq, 8 Realtime, 9 Testlash.
Papkalar tuzilishi: siz bergan topshiriqdagidek, qo'shimcha docs/ papkasi bilan.
