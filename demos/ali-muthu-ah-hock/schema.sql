-- ============================================================
-- ALI, MUTHU & AH HOCK (Wangsa Maju) — pitch demo, prefix am_. Demo Supabase project dlzvfbdolcnxxeavuuan.
-- Live tables: am_items, am_settings, am_orders (orders are wiped and reseeded nightly by am_reset()).
-- History tables (read by the admin Analysis tab, never reset): am_monthly, am_hour_hist, am_item_month.
-- The history is synthetic but drawn from a fixed seed, so the numbers stay the same; every conclusion on the
-- Analysis tab is computed from these rows in the browser, nothing is written in advance.
-- ============================================================

create table if not exists am_settings (
  id int primary key default 1 check (id = 1),
  admin_password text not null,
  open_time text not null, close_time text not null,
  slot_cap int not null,            -- tapau orders the kitchen takes per 15-minute pickup slot
  delivery_commission numeric not null  -- share of each delivery-app order the platform keeps
);
create table if not exists am_items (
  id text primary key, uncle text not null check (uncle in ('ali','muthu','ahhock','minum')),
  name_ms text not null, name_en text not null, desc_ms text, desc_en text,
  price numeric not null, cost numeric not null, available boolean not null default true, sort int not null
);
create table if not exists am_orders (
  id text primary key, ref text not null, day date not null, slot text not null,
  items jsonb not null, total numeric not null, name text not null, phone text not null, note text,
  status text not null default 'baru' check (status in ('baru','masak','siap','ambil','batal')),
  created_at timestamptz not null default now()
);
create table if not exists am_monthly (month date primary key, dine_in numeric not null, tapau numeric not null, delivery numeric not null, bills int not null);
create table if not exists am_hour_hist (dow int, hour int, orders numeric not null, wait_min numeric not null, walkouts numeric not null, primary key (dow, hour));
create table if not exists am_item_month (month date, item_id text references am_items(id), qty int not null, primary key (month, item_id));

alter table am_settings enable row level security; alter table am_items enable row level security; alter table am_orders enable row level security;
alter table am_monthly enable row level security; alter table am_hour_hist enable row level security; alter table am_item_month enable row level security;
create policy am_i_read on am_items for select using (true);
create policy am_o_ins on am_orders for insert with check (status = 'baru' and total > 0 and total < 1000 and jsonb_array_length(items) between 1 and 30);
create policy am_m_read on am_monthly for select using (true);
create policy am_h_read on am_hour_hist for select using (true);
create policy am_im_read on am_item_month for select using (true);
-- am_settings and am_orders have no read policy: they are only reached through the functions below.

create or replace function am_admin_login(pw text) returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from am_settings where id = 1 and admin_password = pw) $$;
create or replace function am_get_all() returns jsonb language sql stable security definer set search_path = public
as $$ select jsonb_build_object('items', coalesce((select jsonb_agg(to_jsonb(t) order by t.sort) from am_items t), '[]'),
  'settings', (select to_jsonb(t) - 'admin_password' from am_settings t where id = 1)) $$;
-- Orders per pickup slot (public: the order form greys out full slots; no names or phones leave the table).
create or replace function am_slot_load(p_day date) returns table(slot text, n bigint) language sql stable security definer set search_path = public
as $$ select o.slot, count(*) from am_orders o where o.day = p_day and o.status <> 'batal' group by o.slot $$;
-- Open kitchen queue (public: the hero shows how busy the kitchen is right now).
create or replace function am_queue() returns table(waiting bigint, cooking bigint) language sql stable security definer set search_path = public
as $$ select count(*) filter (where status = 'baru'), count(*) filter (where status = 'masak') from am_orders
  where day = (now() at time zone 'Asia/Kuala_Lumpur')::date $$;
create or replace function am_list_orders(pw text, p_from date, p_to date) returns setof am_orders language sql stable security definer set search_path = public
as $$ select * from am_orders where am_admin_login(pw) and day between p_from and p_to order by day, slot, created_at $$;
create or replace function am_set_order(pw text, p_id text, p_status text) returns boolean language plpgsql security definer set search_path = public
as $$ begin if not am_admin_login(pw) then return false; end if; update am_orders set status = p_status where id = p_id; return found; end $$;
create or replace function am_set_item(pw text, p_id text, p_price numeric, p_available boolean) returns boolean language plpgsql security definer set search_path = public
as $$ begin if not am_admin_login(pw) or p_price <= 0 then return false; end if; update am_items set price = p_price, available = p_available where id = p_id; return found; end $$;

-- ── menu and settings ──
insert into am_settings values (1, '123123', '07:30', '22:00', 4, 0.30) on conflict (id) do nothing;
insert into am_items (id, uncle, name_ms, name_en, desc_ms, desc_en, price, cost, sort) values
 ('a1','ali','Nasi lemak ayam goreng berempah','Nasi lemak with spiced fried chicken','Nasi santan, sambal manis pedas, telur, kacang dan ikan bilis.','Coconut rice, sweet-hot sambal, egg, peanuts and anchovies.',14.90,5.60,1),
 ('a2','ali','Nasi lemak rendang ayam','Nasi lemak with chicken rendang','Rendang dimasak perlahan sejak subuh.','Rendang slow-cooked from dawn.',15.90,6.10,2),
 ('a3','ali','Mee rebus','Mee rebus','Kuah keledek pekat, telur, tauhu dan limau kasturi.','Thick sweet-potato gravy, egg, tofu and calamansi.',11.90,3.70,3),
 ('a4','ali','Soto ayam','Soto ayam','Sup rempah, nasi impit dan sambal kicap.','Spiced broth, pressed rice and soy sambal.',11.90,3.90,4),
 ('a5','ali','Nasi goreng kampung','Nasi goreng kampung','Ikan bilis, kangkung dan cili padi.','Anchovies, water spinach and bird''s-eye chilli.',12.90,3.80,5),
 ('m1','muthu','Roti canai (2 keping)','Roti canai (2 pieces)','Ditebar depan mata, dengan dal dan kari.','Flipped in front of you, with dhal and curry.',4.50,1.10,6),
 ('m2','muthu','Roti telur','Roti telur','Roti canai dengan telur dan bawang.','Roti canai with egg and onion.',5.50,1.50,7),
 ('m3','muthu','Roti jala kari ayam','Roti jala with chicken curry','Lima helai roti jala, kari ayam pekat.','Five lacy pancakes, thick chicken curry.',12.90,4.20,8),
 ('m4','muthu','Thosai masala','Masala thosai','Thosai rangup berinti kentang masala.','Crisp thosai filled with masala potato.',8.90,2.40,9),
 ('m5','muthu','Mee goreng mamak','Mee goreng mamak','Mi kuning, sotong, tauhu dan kentang.','Yellow noodles, squid, tofu and potato.',11.90,3.60,10),
 ('h1','ahhock','Char kuey teow','Char kuey teow','Digoreng atas api besar: udang, kerang dan taugeh.','Fried over high fire: prawns, cockles and bean sprouts.',12.90,4.60,11),
 ('h2','ahhock','Chicken chop Hainan','Hainanese chicken chop','Kuah lada hitam, kentang dan sayur.','Black pepper sauce, potatoes and vegetables.',18.90,7.40,12),
 ('h3','ahhock','Laksa kari','Curry laksa','Kuah santan pedas, tauhu pok dan udang.','Spicy coconut broth, tofu puffs and prawns.',13.90,4.90,13),
 ('h4','ahhock','Roti bakar kaya + 2 telur separuh masak','Kaya toast + 2 soft-boiled eggs','Roti arang, kaya buatan sendiri, mentega sejuk.','Charcoal toast, house kaya, cold butter.',6.90,1.90,14),
 ('h5','ahhock','Chee cheong fun','Chee cheong fun','Kuah manis, bijan dan cili.','Sweet sauce, sesame and chilli.',8.90,2.30,15),
 ('d1','minum','Teh tarik','Teh tarik','Ditarik tinggi, berbuih tebal.','Pulled high, thick foam.',3.90,0.70,16),
 ('d2','minum','Kopi O','Kopi O','Kopi hitam, digoreng dengan mentega.','Black coffee, butter-roasted beans.',2.90,0.45,17),
 ('d3','minum','Kopi peng','Iced kopi','Kopi susu ais.','Iced coffee with milk.',4.20,0.80,18),
 ('d4','minum','Cham peng','Iced cham','Kopi campur teh, ais.','Coffee and tea, iced.',4.20,0.80,19),
 ('d5','minum','Milo dinosaur','Milo dinosaur','Milo ais dengan serbuk Milo di atas.','Iced Milo topped with Milo powder.',6.90,1.70,20),
 ('d6','minum','Air bandung','Air bandung','Susu sirap mawar.','Rose syrup milk.',4.50,0.90,21),
 ('d7','minum','Limau ais','Iced calamansi','Limau kasturi segar.','Fresh calamansi.',3.90,0.60,22)
on conflict (id) do nothing;

-- ── history (fixed seed: same numbers on every run) ──
do $$
declare m date; i int := 0; ram boolean; hol boolean; tr numeric; dn numeric; tp numeric; dl numeric; d int; h int; o numeric; cap numeric; r record; base numeric;
begin
  perform setseed(0.3417);   -- run once on empty tables
  for m in select generate_series('2024-12-01'::date, '2026-11-01'::date, interval '1 month')::date loop
    ram := m in ('2025-03-01','2026-02-01');                         -- Ramadan months: lunch dine-in falls
    hol := extract(month from m) in (6, 12) or m in ('2025-01-01');  -- school holidays: families out for brunch
    tr  := 1 + i * 0.0045;                                           -- slow growth
    dn  := round((78000 * tr * (case when ram then 0.68 when hol then 1.09 else 1 end) * (0.96 + random() * 0.08))::numeric, -1);
    tp  := round((19500 * tr * (case when ram then 1.22 else 1 end) * (0.95 + random() * 0.10))::numeric, -1);
    dl  := round((15000 * (1 + i * 0.028) * (case when ram then 1.35 else 1 end) * (0.94 + random() * 0.12))::numeric, -1);
    insert into am_monthly values (m, dn, tp, dl, round((dn + tp + dl) / 23.4));
    for r in select id, price from am_items order by sort loop
      base := case r.id when 'a1' then 2300 when 'a2' then 900 when 'a3' then 520 when 'a4' then 430 when 'a5' then 610
        when 'm1' then 3100 when 'm2' then 1350 when 'm3' then 380 when 'm4' then 560 when 'm5' then 720
        when 'h1' then 980 when 'h2' then 640 when 'h3' then 590 when 'h4' then 1500 when 'h5' then 140
        when 'd1' then 4200 when 'd2' then 1600 when 'd3' then 1900 when 'd4' then 700 when 'd5' then 820 when 'd6' then 260 when 'd7' then 1100 end;
      insert into am_item_month values (m, r.id, round(base * tr * (case when ram then 0.75 else 1 end) * (case when r.id = 'h5' then 1 - i * 0.012 else 1 end) * (0.92 + random() * 0.16)));
    end loop;
    i := i + 1;
  end loop;
  -- Average orders, wait for a counter tapau (minutes) and people who left the queue, per weekday and hour, last 12 weeks.
  for d in 0..6 loop for h in 7..21 loop
    o := case
      when d in (0, 6) then (case when h between 8 and 11 then 62 when h between 12 and 14 then 48 when h between 18 and 20 then 40 else 16 end)
      else (case when h = 8 then 54 when h = 7 or h = 9 then 30 when h between 12 and 13 then 71 when h = 14 then 34 when h between 18 and 20 then 33 else 13 end)
    end * (0.92 + random()::numeric * 0.16);
    cap := 50;                                                        -- what the kitchen clears in an hour before queues build
    insert into am_hour_hist values (d, h, round(o, 1), round(6 + greatest(0, o - cap) * 0.55 + random()::numeric * 2, 1), round(greatest(0, o - cap) * 0.22 * (0.8 + random()::numeric * 0.4), 1));
  end loop; end loop;
end $$;
-- Dish quantities scaled so that each month's dishes add up to that month's sales.
with r as (select im.month, sum(im.qty * i.price) rev from am_item_month im join am_items i on i.id = im.item_id group by im.month)
update am_item_month im set qty = round(im.qty * (m.dine_in + m.tapau + m.delivery) / r.rev) from r, am_monthly m where r.month = im.month and m.month = im.month;
-- Chee cheong fun slowly loses customers, so the falling-dish check has something real to find (or not, if you change this).
update am_item_month set qty = round(qty * (1 - 0.015 * ((extract(year from month) - 2024) * 12 + extract(month from month) - 12))) where item_id = 'h5';

-- ── nightly reset: wipe and reseed only this demo's orders, put the menu back ──
create or replace function am_reset() returns void language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Kuala_Lumpur')::date; k int; s int; its jsonb; tot numeric; st text;
  names text[] := array['Aisyah','Hafiz','Mei Ling','Rajesh','Nurul','Kumar','Wei Jie','Farah','Siva','Amir','Pei Shan','Zul','Devi','Azri','Jason'];
begin
  delete from am_orders where true;
  update am_items set available = true where true;
  update am_items set price = v.p from (values ('a1',14.90),('a2',15.90),('a3',11.90),('a4',11.90),('a5',12.90),('m1',4.50),('m2',5.50),('m3',12.90),('m4',8.90),('m5',11.90),
    ('h1',12.90),('h2',18.90),('h3',13.90),('h4',6.90),('h5',8.90),('d1',3.90),('d2',2.90),('d3',4.20),('d4',4.20),('d5',6.90),('d6',4.50),('d7',3.90)) v(id, p) where am_items.id = v.id;
  update am_items set available = false where id = 'm3';           -- roti jala sold out, so the "habis" state shows
  for k in 1..18 loop
    s := (array[480,495,510,720,735,750,765,780,795,1110,1125,1140,525,810,1155,540,825,1170])[k];   -- minutes after midnight
    select jsonb_agg(jsonb_build_object('id', x.id, 'qty', x.q)), sum(x.price * x.q) into its, tot
      from (select id, price, 1 + floor(random() * 2)::int q from am_items where available order by random() limit 2 + floor(random() * 3)::int) x;
    st := case when k <= 6 then 'ambil' when k <= 9 then 'siap' when k <= 11 then 'masak' else 'baru' end;
    insert into am_orders (id, ref, day, slot, items, total, name, phone, note, status, created_at) values
      ('am_s' || k, upper(substr(md5(random()::text), 1, 6)), d, lpad((s / 60)::text, 2, '0') || ':' || lpad((s % 60)::text, 2, '0'), its, tot,
       names[1 + floor(random() * 15)::int], '01' || (2 + floor(random() * 8)::int) || '-' || lpad(floor(random() * 10000000)::text, 7, '0'),
       (array[null, null, null, 'Kurang pedas', 'Sambal asing', 'Tak nak bawang'])[1 + floor(random() * 6)::int], st, now() - interval '1 hour');
  end loop;
end $$;
select am_reset();
select cron.schedule('am-reset-daily', '15 19 * * *', 'select am_reset()');
