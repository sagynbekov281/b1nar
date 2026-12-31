import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'config.dart';

typedef Item = Map<String, dynamic>;
SupabaseClient get db => Supabase.instance.client;
final cart = ValueNotifier<List<Item>>([]);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Supabase.initialize(url: supabaseUrl, anonKey: supabaseKey);
  FlutterError.onError = (details) {
    FlutterError.presentError(details);
    final text = details.exceptionAsString();
    db.from('errors').insert({'source': 'приложение', 'message': text.length > 500 ? text.substring(0, 500) : text}).then((_) {}, onError: (_) {});
  };
  runApp(const App());
}

class App extends StatelessWidget {
  const App({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        title: appName,
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          colorScheme: ColorScheme.fromSeed(seedColor: const Color(accentColor), brightness: darkTheme ? Brightness.dark : Brightness.light, primary: const Color(accentColor), surface: const Color(backgroundColor)),
          scaffoldBackgroundColor: const Color(backgroundColor),
        ),
        home: const Shell(),
      );
}

void toast(BuildContext c, String text) => ScaffoldMessenger.of(c).showSnackBar(SnackBar(content: Text(text)));

class Shell extends StatefulWidget {
  const Shell({super.key});
  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  int tab = 0;
  final pages = const [Catalog(), ProductCatalog(), CartPage(), ContactsPage(), Profile()];
  final labels = const ['Главная', 'Каталог', 'Корзина', 'Контакты', 'Профиль'];
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(tab == 2 ? cartTitle : labels[tab] == 'Главная' ? appName : labels[tab])),
        body: IndexedStack(index: tab, children: pages),
        bottomNavigationBar: NavigationBar(
          selectedIndex: tab,
          onDestinationSelected: (i) => setState(() => tab = i),
          destinations: const [
            NavigationDestination(icon: Icon(Icons.home_outlined), label: 'Главная'),
            NavigationDestination(icon: Icon(Icons.grid_view_outlined), label: 'Каталог'),
            NavigationDestination(icon: Icon(Icons.shopping_bag_outlined), label: cartTitle),
            NavigationDestination(icon: Icon(Icons.contact_phone_outlined), label: 'Контакты'),
            NavigationDestination(icon: Icon(Icons.person_outline), label: 'Профиль'),
          ],
        ),
      );
}

Widget photo(Item item, double height) => Image.network(item['image'] ?? '', height: height, width: double.infinity, fit: BoxFit.cover,
    errorBuilder: (_, __, ___) => SizedBox(height: height, child: const Icon(Icons.image_outlined, size: 40)));

class Catalog extends StatefulWidget {
  const Catalog({super.key});
  @override
  State<Catalog> createState() => _CatalogState();
}

class _CatalogState extends State<Catalog> {
  late Future<List<Item>> items = load();
  String search = '', category = 'Все';
  Future<List<Item>> load() async => await db.from('items').select().order('id');

  List<Widget> section(String block, List<Item> shown, List<Item> all) {
    switch (block) {
      case 'hero':
        return [
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(color: const Color(accentColor), borderRadius: BorderRadius.circular(18)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Text('ДОБРО ПОЖАЛОВАТЬ', style: TextStyle(fontSize: 10, letterSpacing: 1.2)),
              const SizedBox(height: 8),
              Text(appName, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold)),
              const SizedBox(height: 4),
              const Text('Выберите то, что вам нужно'),
              const SizedBox(height: 12),
              Text(actionTitle, style: const TextStyle(fontWeight: FontWeight.w600)),
            ]),
          ),
          const SizedBox(height: 12),
        ];
      case 'search':
        return [
          TextField(decoration: const InputDecoration(hintText: 'Поиск…', prefixIcon: Icon(Icons.search), border: OutlineInputBorder()), onChanged: (v) => setState(() => search = v)),
          const SizedBox(height: 12),
        ];
      case 'categories':
        return [
          Wrap(spacing: 8, runSpacing: 4, children: [
            for (final c in {'Все', ...all.map((i) => '${i['category']}')})
              ChoiceChip(label: Text(c), selected: c == category, onSelected: (_) => setState(() => category = c)),
          ]),
          const SizedBox(height: 12),
        ];
      case 'catalog':
        if (gridLayout) {
          return [GridView.count(crossAxisCount: 2, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(), childAspectRatio: 0.72, children: [for (final i in shown) card(i, 120)])];
        }
        return [for (final i in shown) card(i, 180)];
      case 'promo':
        return [
          Card(
            color: const Color(accentColor).withOpacity(0.14),
            child: const Padding(
              padding: EdgeInsets.all(16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('СПЕЦИАЛЬНО ДЛЯ ВАС'),
                SizedBox(height: 6),
                Text('Выгодное предложение', style: TextStyle(fontWeight: FontWeight.bold)),
                Text('Сделайте первый заказ сегодня'),
              ]),
            ),
          ),
          const SizedBox(height: 8),
        ];
      case 'contacts':
        return [
          Card(
            child: ListTile(
              leading: const Icon(Icons.support_agent),
              title: const Text('Связаться с нами'),
              subtitle: Text(contactPhone.isEmpty ? noteLabel : contactPhone),
            ),
          ),
          const SizedBox(height: 8),
        ];
      case 'about':
        return [const Card(child: ListTile(leading: Icon(Icons.info_outline), title: Text('О нас'), subtitle: Text(aboutText))), const SizedBox(height: 8)];
      case 'hours':
        return [const Card(child: ListTile(leading: Icon(Icons.schedule), title: Text('Часы работы'), subtitle: Text(hoursText))), const SizedBox(height: 8)];
      default:
        return [];
    }
  }

  @override
  Widget build(BuildContext context) => FutureBuilder<List<Item>>(
        future: items,
        builder: (context, snap) {
          if (snap.hasError) return Center(child: TextButton(onPressed: () => setState(() => items = load()), child: const Text('Не загрузилось. Повторить')));
          if (!snap.hasData) return const Center(child: CircularProgressIndicator());
          final all = snap.data!;
          final shown = all.where((i) => (category == 'Все' || i['category'] == category) && '${i['title']}'.toLowerCase().contains(search.toLowerCase())).toList();
          return RefreshIndicator(
            onRefresh: () async {
              final next = load();
              setState(() => items = next);
              await next;
            },
            child: ListView(padding: const EdgeInsets.all(16), children: [
              for (final block in layoutBlocks) ...section(block, shown, all),
            ]),
          );
        },
      );

  // Long press on a card: change or delete it (the database allows this only to admins)
  Future<void> manage(Item item) async {
    if (db.auth.currentUser == null) return;
    final title = TextEditingController(text: '${item['title']}'), price = TextEditingController(text: '${item['price']}');
    final action = await showDialog<String>(
      context: context,
      builder: (c) => AlertDialog(
        content: Column(mainAxisSize: MainAxisSize.min, children: [TextField(controller: title), TextField(controller: price, keyboardType: TextInputType.number)]),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, 'delete'), child: const Text('Удалить')),
          TextButton(onPressed: () => Navigator.pop(c, 'photo'), child: const Text('Фото')),
          TextButton(onPressed: () => Navigator.pop(c, 'save'), child: const Text('Сохранить')),
        ],
      ),
    );
    if (action == null) return;
    try {
      final query = db.from('items');
      List changed = [];
      if (action == 'delete') changed = await query.delete().eq('id', item['id']).select();
      if (action == 'save') changed = await query.update({'title': title.text, 'price': num.tryParse(price.text) ?? item['price']}).eq('id', item['id']).select();
      if (action == 'photo') {
        final file = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1200, imageQuality: 80);
        if (file == null) return;
        final path = '${item['id']}-${DateTime.now().millisecondsSinceEpoch}.jpg';
        await db.storage.from('photos').uploadBinary(path, await file.readAsBytes());
        changed = await query.update({'image': db.storage.from('photos').getPublicUrl(path)}).eq('id', item['id']).select();
      }
      if (!mounted) return;
      if (changed.isEmpty) return toast(context, 'Это может только администратор');
      setState(() => items = load());
    } catch (_) {
      if (mounted) toast(context, 'Не получилось');
    }
  }

  Widget card(Item item, double height) => Card(
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onLongPress: () => manage(item),
          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => Details(item))),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            photo(item, height),
            Padding(padding: const EdgeInsets.all(10), child: Text('${item['title']}\n${item['price']} сом', maxLines: 3, overflow: TextOverflow.ellipsis)),
          ]),
        ),
      );
}

class ProductCatalog extends StatefulWidget {
  const ProductCatalog({super.key});
  @override
  State<ProductCatalog> createState() => _ProductCatalogState();
}

class _ProductCatalogState extends State<ProductCatalog> {
  late Future<List<Item>> items = db.from('items').select().order('id');
  String search = '', category = 'Все';

  @override
  Widget build(BuildContext context) => FutureBuilder<List<Item>>(
        future: items,
        builder: (context, snap) {
          if (snap.hasError) {
            return Center(child: TextButton(onPressed: () => setState(() => items = db.from('items').select().order('id')), child: const Text('Не загрузилось. Повторить')));
          }
          if (!snap.hasData) return const Center(child: CircularProgressIndicator());
          final all = snap.data!;
          final shown = all.where((item) => (category == 'Все' || item['category'] == category) && '${item['title']}'.toLowerCase().contains(search.toLowerCase())).toList();
          final cards = [for (final item in shown) Card(
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => Details(item))),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                photo(item, gridLayout ? 120 : 180),
                Padding(padding: const EdgeInsets.all(10), child: Text('${item['title']}\n${item['price']} сом', maxLines: 3, overflow: TextOverflow.ellipsis)),
              ]),
            ),
          )];
          return RefreshIndicator(
            onRefresh: () async {
              final next = db.from('items').select().order('id');
              setState(() => items = next);
              await next;
            },
            child: ListView(padding: const EdgeInsets.all(16), children: [
              TextField(decoration: const InputDecoration(hintText: 'Поиск в каталоге…', prefixIcon: Icon(Icons.search), border: OutlineInputBorder()), onChanged: (value) => setState(() => search = value)),
              const SizedBox(height: 12),
              Wrap(spacing: 8, children: [for (final value in {'Все', ...all.map((item) => '${item['category']}' )}) ChoiceChip(label: Text(value), selected: value == category, onSelected: (_) => setState(() => category = value))]),
              const SizedBox(height: 12),
              if (gridLayout) GridView.count(crossAxisCount: 2, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(), childAspectRatio: 0.72, children: cards) else ...cards,
              if (shown.isEmpty) const Padding(padding: EdgeInsets.all(24), child: Center(child: Text('Ничего не найдено'))),
            ]),
          );
        },
      );
}

class Details extends StatelessWidget {
  const Details(this.item, {super.key});
  final Item item;
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text('${item['title']}')),
        body: ListView(children: [
          photo(item, 260),
          Padding(
            padding: const EdgeInsets.all(20),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Text('${item['price']} сом', style: Theme.of(context).textTheme.headlineSmall),
              const SizedBox(height: 8),
              Text('${item['description'] ?? ''}'),
              const SizedBox(height: 24),
              FilledButton(
                onPressed: () {
                  cart.value = [...cart.value, item];
                  toast(context, 'Добавлено');
                },
                child: const Text(actionTitle),
              ),
            ]),
          ),
        ]),
      );
}

class ContactsPage extends StatelessWidget {
  const ContactsPage({super.key});
  @override
  Widget build(BuildContext context) => ListView(padding: const EdgeInsets.all(16), children: [
        if (contactPhone.isNotEmpty) Card(child: ListTile(leading: const Icon(Icons.phone_outlined), title: const Text('Телефон'), subtitle: SelectableText(contactPhone))),
        if (contactEmail.isNotEmpty) Card(child: ListTile(leading: const Icon(Icons.email_outlined), title: const Text('Email'), subtitle: SelectableText(contactEmail))),
        if (contactAddress.isNotEmpty) Card(child: ListTile(leading: const Icon(Icons.location_on_outlined), title: const Text('Адрес'), subtitle: SelectableText(contactAddress))),
        if (contactPhone.isEmpty && contactEmail.isEmpty && contactAddress.isEmpty)
          const Center(child: Padding(padding: EdgeInsets.all(24), child: Text('Контактные данные пока не добавлены'))),
      ]);
}

class CartPage extends StatefulWidget {
  const CartPage({super.key});
  @override
  State<CartPage> createState() => _CartPageState();
}

class _CartPageState extends State<CartPage> {
  final phone = TextEditingController(), note = TextEditingController(), promo = TextEditingController();
  bool busy = false;
  @override
  void dispose() {
    phone.dispose();
    note.dispose();
    promo.dispose();
    super.dispose();
  }

  Future<void> send() async {
    if (db.auth.currentUser == null) return toast(context, 'Сначала войдите во вкладке «Профиль»');
    if (phone.text.trim().length < 9) return toast(context, 'Укажите телефон');
    setState(() => busy = true);
    try {
      await db.from('orders').insert({'item_ids': cart.value.map((i) => i['id']).toList(), 'phone': phone.text.trim(), 'note': note.text.trim(), 'promo': promo.text.trim()});
      cart.value = [];
      if (mounted) toast(context, 'Заявка отправлена');
    } catch (_) {
      if (mounted) toast(context, 'Не отправлено, попробуйте ещё раз');
    }
    if (mounted) setState(() => busy = false);
  }

  @override
  Widget build(BuildContext context) => ValueListenableBuilder<List<Item>>(
        valueListenable: cart,
        builder: (context, list, _) => list.isEmpty
            ? const Center(child: Text('Пока пусто'))
            : ListView(padding: const EdgeInsets.all(16), children: [
                for (var n = 0; n < list.length; n++)
                  ListTile(title: Text('${list[n]['title']}'), subtitle: Text('${list[n]['price']} сом'), trailing: IconButton(icon: const Icon(Icons.close), onPressed: () => cart.value = [...list]..removeAt(n))),
                Text('Итого: ${list.fold<num>(0, (s, i) => s + (i['price'] as num))} сом', style: Theme.of(context).textTheme.titleLarge),
                TextField(controller: phone, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'Телефон')),
                TextField(controller: note, decoration: const InputDecoration(labelText: noteLabel)),
                TextField(controller: promo, decoration: const InputDecoration(labelText: 'Промокод (скидка применится к заявке)')),
                const SizedBox(height: 16),
                FilledButton(onPressed: busy ? null : send, child: const Text('Отправить')),
              ]),
      );
}

class Profile extends StatefulWidget {
  const Profile({super.key});
  @override
  State<Profile> createState() => _ProfileState();
}

class _ProfileState extends State<Profile> {
  final email = TextEditingController(), password = TextEditingController();
  @override
  void dispose() {
    email.dispose();
    password.dispose();
    super.dispose();
  }

  Future<void> run(Future<void> Function() action) async {
    try {
      await action();
    } on AuthException catch (e) {
      if (mounted) toast(context, e.message);
    } catch (_) {
      if (mounted) toast(context, 'Ошибка, попробуйте ещё раз');
    }
    if (mounted) setState(() {});
  }

  // Password reset by a code from the email
  Future<void> reset() async {
    final address = email.text.trim();
    if (address.isEmpty) return toast(context, 'Сначала впишите email');
    await run(() => db.auth.resetPasswordForEmail(address));
    if (!mounted) return;
    final code = TextEditingController(), next = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        content: Column(mainAxisSize: MainAxisSize.min, children: [
          TextField(controller: code, decoration: const InputDecoration(labelText: 'Код из письма')),
          TextField(controller: next, obscureText: true, decoration: const InputDecoration(labelText: 'Новый пароль')),
        ]),
        actions: [TextButton(onPressed: () => Navigator.pop(c, true), child: const Text('Сменить'))],
      ),
    );
    if (ok != true) return;
    await run(() async {
      await db.auth.verifyOTP(email: address, token: code.text.trim(), type: OtpType.recovery);
      await db.auth.updateUser(UserAttributes(password: next.text));
    });
  }

  Future<(bool, List<Item>)> load() async {
    final me = await db.from('profiles').select('role').eq('id', db.auth.currentUser!.id).single();
    final List<Item> orders = await db.from('orders').select().order('id', ascending: false);
    return (me['role'] == 'admin', orders);
  }

  Future<void> addItem() async {
    final fields = {for (final k in ['title', 'price', 'category', 'image', 'description']) k: TextEditingController()};
    const labels = {'title': 'Название', 'price': 'Цена', 'category': 'Категория', 'image': 'Ссылка на фото', 'description': 'Описание'};
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        content: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, children: [for (final e in fields.entries) TextField(controller: e.value, decoration: InputDecoration(labelText: labels[e.key]))])),
        actions: [TextButton(onPressed: () => Navigator.pop(c, true), child: const Text('Добавить'))],
      ),
    );
    if (ok == true) {
      await run(() async {
        await db.from('items').insert({for (final e in fields.entries) e.key: e.key == 'price' ? num.tryParse(e.value.text) ?? 0 : e.value.text});
        if (mounted) toast(context, 'Добавлено. Потяните главную вниз, чтобы обновить');
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = db.auth.currentUser;
    if (user == null) {
      return ListView(padding: const EdgeInsets.all(20), children: [
        TextField(controller: email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email')),
        TextField(controller: password, obscureText: true, decoration: const InputDecoration(labelText: 'Пароль')),
        const SizedBox(height: 16),
        FilledButton(onPressed: () => run(() async => await db.auth.signInWithPassword(email: email.text.trim(), password: password.text)), child: const Text('Войти')),
        TextButton(
            onPressed: () => run(() async {
                  final r = await db.auth.signUp(email: email.text.trim(), password: password.text);
                  if (r.session == null && context.mounted) toast(context, 'Подтвердите email по ссылке из письма');
                }),
            child: const Text('Регистрация')),
        TextButton(onPressed: reset, child: const Text('Забыли пароль?')),
      ]);
    }
    return FutureBuilder<(bool, List<Item>)>(
      future: load(),
      builder: (context, snap) {
        final (admin, orders) = snap.data ?? (false, <Item>[]);
        return ListView(padding: const EdgeInsets.all(16), children: [
          ListTile(title: Text(user.email ?? ''), subtitle: Text(admin ? 'Администратор' : 'Покупатель')),
          if (admin) FilledButton(onPressed: addItem, child: const Text('Добавить позицию')),
          for (final o in orders) ListTile(title: Text('Заявка №${o['id']} · ${o['total']} сом'), subtitle: Text(admin ? '${o['phone']} ${o['note']}' : '${o['status']}')),
          TextButton(onPressed: () => run(() => db.auth.signOut()), child: const Text('Выйти')),
        ]);
      },
    );
  }
}
