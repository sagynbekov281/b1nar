import { structureFlutter } from './structure'
import mainDart from './main.dart?raw'

export type MobileApp = { id: string; group: string; name: string; action: string; cart: string; note: string; items: [string, number, string][] }
const a = (id: string, group: string, name: string, action: string, cart: string, note: string, items: string): MobileApp =>
  ({ id, group, name, action, cart, note, items: items.split(';').map(x => { const [t, p, c] = x.split('|'); return [t, +p, c] }) })

export const mobileBlockOptions = [
  { id: 'hero', name: 'Обложка' },
  { id: 'search', name: 'Поиск' },
  { id: 'categories', name: 'Категории' },
  { id: 'catalog', name: 'Каталог' },
  { id: 'promo', name: 'Предложение' },
  { id: 'contacts', name: 'Контакты' },
  { id: 'about', name: 'О нас' },
  { id: 'hours', name: 'Часы работы' },
] as const
export type MobileBlockType = typeof mobileBlockOptions[number]['id']
export type MobileBlock = { id: MobileBlockType; type: MobileBlockType }
const DEFAULT_MOBILE_BLOCKS: MobileBlockType[] = ['hero', 'search', 'categories', 'catalog']
export const defaultMobileBlocks: MobileBlock[] = DEFAULT_MOBILE_BLOCKS.map(type => ({ id: type, type }))

export const mobileApps = [
  a('shoes', 'Магазины', 'Обувь', 'В корзину', 'Корзина', 'Адрес доставки', 'Кроссовки|4200|Спорт;Ботинки|5500|Зима;Туфли|3900|Классика;Сандалии|1800|Лето'),
  a('cosmetics', 'Магазины', 'Косметика', 'В корзину', 'Корзина', 'Адрес доставки', 'Крем|900|Уход;Сыворотка|1400|Уход;Помада|700|Макияж;Духи|3500|Ароматы'),
  a('furniture', 'Магазины', 'Мебель', 'В корзину', 'Корзина', 'Адрес доставки', 'Стул|2500|Кухня;Диван|28000|Гостиная;Стол|7000|Кухня;Шкаф|18000|Спальня'),
  a('books', 'Магазины', 'Книжный', 'В корзину', 'Корзина', 'Адрес доставки', 'Роман|450|Проза;Учебник|600|Учёба;Детская книга|350|Детям;Блокнот|200|Канцелярия'),
  a('pharmacy', 'Здоровье', 'Аптека', 'Выбрать', 'Запись', 'Удобное время', 'Витамины|650|Витамины;Маска|20|Защита;Термометр|500|Приборы;Крем|300|Уход'),
  a('pets', 'Магазины', 'Зоотовары', 'В корзину', 'Корзина', 'Адрес доставки', 'Корм|900|Кошки;Поводок|400|Собаки;Лежанка|1500|Дом;Игрушка|250|Игры'),
  a('sushi', 'Еда', 'Суши', 'В корзину', 'Корзина', 'Адрес доставки', 'Филадельфия|520|Роллы;Калифорния|450|Роллы;Сет|1600|Сеты;Мисо|220|Супы'),
  a('pizza', 'Еда', 'Пиццерия', 'В корзину', 'Корзина', 'Адрес доставки', 'Маргарита|480|Пицца;Пепперони|560|Пицца;Паста|390|Горячее;Лимонад|150|Напитки'),
  a('bakery', 'Еда', 'Пекарня', 'В корзину', 'Корзина', 'Адрес доставки', 'Лепёшка|40|Хлеб;Багет|80|Хлеб;Самса|90|Выпечка;Торт|1500|Торты'),
  a('barber', 'Услуги', 'Барбершоп', 'Выбрать', 'Запись', 'Удобное время', 'Стрижка|700|Волосы;Борода|500|Борода;Комплекс|1100|Комплексы;Укладка|300|Волосы'),
  a('cleaning', 'Услуги', 'Клининг', 'Выбрать', 'Запись', 'Удобное время', 'Квартира|1500|Уборка;После ремонта|4000|Уборка;Диван|900|Химчистка;Ковёр|800|Химчистка'),
  a('auto', 'Услуги', 'Автосервис', 'Выбрать', 'Запись', 'Удобное время', 'Диагностика|700|Осмотр;Замена масла|500|Обслуживание;Шиномонтаж|800|Колёса;Мойка|400|Уход'),
  a('events', 'Путешествия', 'Афиша', 'В корзину', 'Корзина', 'Адрес доставки', 'Концерт|800|Музыка;Театр|600|Театр;Выставка|300|Искусство;Мастер-класс|1200|Обучение'),
  a('rent', 'Путешествия', 'Прокат', 'В корзину', 'Корзина', 'Адрес доставки', 'Палатка|500|Отдых;Велосипед|600|Спорт;Авто|3500|Транспорт;Камера|900|Техника'),

  a('gadgets', 'Магазины', 'Гаджеты', 'В корзину', 'Корзина', 'Адрес доставки', 'Смартфон|32000|Телефоны;Наушники|5500|Аудио;Часы|8900|Носимое;Чехол|600|Аксессуары'),
  a('market', 'Магазины', 'Маркетплейс', 'В корзину', 'Корзина', 'Пункт выдачи', 'Кроссовки|3900|Обувь;Рюкзак|2100|Сумки;Лампа|900|Дом;Кружка|350|Дом'),
  a('taxi', 'Услуги', 'Такси', 'Выбрать', 'Заказ', 'Откуда и куда', 'Эконом|80|Город;Комфорт|130|Город;Доставка|100|Посылки;Межгород|900|Дальние'),
  a('stream', 'Услуги', 'Музыка и кино', 'Подключить', 'Подписка', 'Комментарий', 'Личный|199|Тарифы;Семейный|399|Тарифы;Студент|99|Тарифы;Подарок|500|Ещё'),
  a('fitness', 'Здоровье', 'Фитнес', 'Записаться', 'Запись', 'Удобное время', 'Зал|2000|Абонементы;Йога|2500|Группы;Бассейн|3000|Абонементы;Тренер|6000|Персонально'),
  a('hotel', 'Путешествия', 'Отель', 'Забронировать', 'Бронь', 'Даты заезда', 'Стандарт|3000|Номера;Семейный|4500|Номера;Люкс|7000|Номера;Трансфер|800|Услуги'),
  a('clothes', 'Магазины', 'Магазин одежды', 'В корзину', 'Корзина', 'Адрес и размер', 'Футболка|900|Верх;Худи|2200|Верх;Джинсы|2500|Низ;Кроссовки|4200|Обувь'),
  a('electronics', 'Магазины', 'Магазин техники', 'В корзину', 'Корзина', 'Адрес доставки', 'Наушники|3500|Аудио;Колонка|4800|Аудио;Зарядка|900|Аксессуары;Чехол|500|Аксессуары'),
  a('grocery', 'Магазины', 'Продукты на дом', 'В корзину', 'Корзина', 'Адрес доставки', 'Яблоки, кг|120|Фрукты;Молоко|80|Молочное;Лепёшка|40|Хлеб;Мёд|600|Сладкое'),
  a('flowers', 'Магазины', 'Цветы', 'В корзину', 'Корзина', 'Адрес и открытка', 'Розы|1800|Букеты;Тюльпаны|1200|Букеты;Орхидея|2000|В горшке;Открытка|100|Подарки'),
  a('food', 'Еда', 'Доставка еды', 'В заказ', 'Заказ', 'Адрес доставки', 'Плов|320|Горячее;Лагман|290|Горячее;Самса|90|Выпечка;Чай|60|Напитки'),
  a('coffee', 'Еда', 'Кофейня', 'В заказ', 'Заказ', 'Когда заберёте', 'Капучино|180|Кофе;Латте|200|Кофе;Круассан|150|Выпечка;Чизкейк|250|Десерты'),
  a('salon', 'Услуги', 'Салон красоты', 'Выбрать', 'Запись', 'Удобные дата и время', 'Стрижка|900|Волосы;Окрашивание|2500|Волосы;Маникюр|800|Ногти;Макияж|1500|Лицо'),
  a('courses', 'Обучение', 'Учебный центр', 'Записаться', 'Мои курсы', 'Имя ученика', 'Английский|3000|Языки;Корейский|3500|Языки;Программирование|5000|IT;Математика|2500|Школа'),
  a('clinic', 'Здоровье', 'Клиника', 'Выбрать', 'Запись', 'Удобные дата и время', 'Терапевт|800|Врачи;Стоматолог|1200|Врачи;УЗИ|900|Диагностика;Анализы|500|Диагностика'),
  a('tours', 'Путешествия', 'Туры', 'Выбрать тур', 'Бронь', 'Дата и число человек', 'Иссык-Куль|25000|Озёра;Сон-Куль|18000|Озёра;Ала-Арча|2500|Горы;Арсланбоб|11000|Природа'),
]

export type Look = { name: string; accent: string; bg: string; grid: boolean; blocks: MobileBlock[]; about?: string; hours?: string; phone: string; email: string; address: string; url: string; key: string }
const image = (app: MobileApp, i: number) => `https://picsum.photos/seed/${app.id}${i}/600/400`
export const itemImage = image
const q = (s: string) => `'${s.replace(/'/g, "''")}'`
const d = (s: string) => `'${s.replace(/[\\'$]/g, '\\$&').replace(/\s+/g, ' ')}'`
const isDark = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 128 }
const dartList = (values: string[]) => `<String>[${values.map(d).join(', ')}]`

const schema = (app: MobileApp) => `-- Supabase: SQL Editor -> paste everything -> Run
create table profiles (id uuid primary key references auth.users on delete cascade, role text not null default 'user');
create table items (id bigint generated always as identity primary key, title text not null, price numeric not null check (price >= 0), category text not null default '', stock int check (stock >= 0), image text not null default '', description text not null default '');
create table orders (id bigint generated always as identity primary key, user_id uuid not null default auth.uid() references auth.users on delete cascade, item_ids bigint[] not null check (cardinality(item_ids) between 1 and 100), total numeric not null default 0, phone text not null, note text not null default '', promo text not null default '', status text not null default 'новая', created_at timestamptz not null default now());

create function is_admin() returns boolean language sql security definer set search_path = public as $$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin') $$;
create function new_user() returns trigger language plpgsql security definer set search_path = public as $$ begin insert into profiles (id) values (new.id); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function new_user();
create table promos (code text primary key, percent int not null check (percent between 1 and 90));
create table errors (id bigint generated always as identity primary key, source text not null check (length(source) < 50), message text not null check (length(message) <= 500), created_at timestamptz not null default now());
alter table promos enable row level security;
alter table errors enable row level security;
create policy "admin promos" on promos for all using (is_admin()) with check (is_admin());
create policy "report errors" on errors for insert with check (true);
create policy "admin reads errors" on errors for select using (is_admin());

-- The total and status are set by the database, so the app cannot fake them
create function price_order() returns trigger language plpgsql security definer set search_path = public as $$ begin
  new.total := (select coalesce(sum(i.price), 0) from unnest(new.item_ids) x join items i on i.id = x); new.total := round(new.total * (100 - coalesce((select percent from promos where code = upper(trim(new.promo))), 0)) / 100.0);
  -- Take goods from stock; an empty stock means "not counted"
  declare x bigint; begin
    foreach x in array new.item_ids loop
      update items set stock = stock - 1 where id = x and (stock is null or stock > 0);
      if not found then raise exception 'Товара нет в наличии'; end if;
    end loop;
  end;
  new.status := 'новая'; new.user_id := auth.uid(); return new; end $$;
create trigger order_total before insert on orders for each row execute function price_order();

alter table profiles enable row level security;
alter table items enable row level security;
alter table orders enable row level security;
create policy "own profile" on profiles for select using (id = auth.uid());
create policy "read items" on items for select using (true);
create policy "admin items" on items for all using (is_admin()) with check (is_admin());
create policy "create own order" on orders for insert with check (user_id = auth.uid());
create policy "read orders" on orders for select using (user_id = auth.uid() or is_admin());
create policy "admin orders" on orders for update using (is_admin());

insert into items (title, price, category, image) values
${app.items.map(([t, p, c], i) => `  (${q(t)}, ${p}, ${q(c)}, ${q(image(app, i))})`).join(',\n')};

insert into storage.buckets (id, name, public) values ('photos', 'photos', true);
create policy "admin uploads photos" on storage.objects for insert with check (bucket_id = 'photos' and public.is_admin());

-- After you register in the app, make yourself admin (put your email):
-- update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@mail.com');
`

export const flutterFiles = (...args: Parameters<typeof rawFlutterFiles>) => structureFlutter(rawFlutterFiles(...args))
function rawFlutterFiles(app: MobileApp, look: Look): Record<string, string> {
  const color = (c: string) => '0xFF' + c.slice(1)
  return {
    'lib/main.dart': mainDart,
    'lib/config.dart': `const appName = ${d(look.name)};
const supabaseUrl = ${d(look.url || 'https://YOUR_PROJECT.supabase.co')};
const supabaseKey = ${d(look.key || 'YOUR_ANON_KEY')};
const accentColor = ${color(look.accent)};
const backgroundColor = ${color(look.bg)};
const darkTheme = ${isDark(look.bg)};
const gridLayout = ${look.grid};
const layoutBlocks = ${dartList(look.blocks.map(block => block.type))};
const contactPhone = ${d(look.phone)};
const contactEmail = ${d(look.email)};
const contactAddress = ${d(look.address || app.note)};
const actionTitle = ${d(app.action)};
const cartTitle = ${d(app.cart)};
const aboutText = ${d(look.about || 'Расскажите о себе')};
const hoursText = ${d(look.hours || 'Ежедневно 09:00–20:00')};
const noteLabel = ${d(app.note)};
`,
    'pubspec.yaml': `name: my_app
publish_to: none
version: 1.0.0+1
environment:
  sdk: ">=3.3.0 <4.0.0"
dependencies:
  flutter:
    sdk: flutter
  supabase_flutter: ^2.12.0
  image_picker: ^1.1.2
flutter:
  uses-material-design: true
`,
    'supabase/schema.sql': schema(app),
    'README.md': `# ${look.name}

Полноценное Flutter-приложение: главная, каталог, корзина, контакты и профиль. Вкладки переключаются в нижней панели; товары открываются отдельно, а заказ отправляется из корзины.

## Запуск
1. Создайте проект на supabase.com, откройте SQL Editor и выполните весь файл supabase/schema.sql.
2. Впишите Project URL и anon (или publishable) ключ в lib/config.dart. Ключ service_role в приложение не вставляйте.
3. В этой папке выполните: flutter create . && flutter pub get && flutter run
4. Для APK добавьте в android/app/src/main/AndroidManifest.xml строку <uses-permission android:name="android.permission.INTERNET" />, затем выполните flutter build apk.

## Настройка и публикация
- Тема, раскладка главной, товары и контакты задаются в lib/config.dart и supabase/schema.sql.
- Регистрация и вход доступны во вкладке «Профиль». Чтобы оформить заказ, войдите в аккаунт.
- Для сброса пароля настройте письмо Recovery в Supabase Auth.
- Чтобы управлять товарами, назначьте пользователю роль admin SQL-командой из конца schema.sql. Администратор может добавлять товары и менять их по долгому нажатию на карточку.
`,
  }
}
