# Техническая документация Wishlist Helper

## Общее описание

Wishlist Helper — расширение для Visual Studio Code для ведения списка желаний. Для каждой записи сохраняются название, цена и приоритет. Список можно просматривать, удалять из него записи и считать общую стоимость.

Проект написан на TypeScript с использованием VS Code API.

## Структура данных и хранение

Для одного желания используется интерфейс `Wish`:

```ts
interface Wish {
  name: string;
  price: number;
  priority: number;
}
```

Все записи хранятся в массиве. Для хранения в VS Code используется ключ `wishlist.items`.

```ts
const STORAGE_KEY = 'wishlist.items';

function readWishes(context: vscode.ExtensionContext): Wish[] {
  return context.globalState.get<Wish[]>(STORAGE_KEY, []);
}

async function saveWishes(
  context: vscode.ExtensionContext,
  wishes: Wish[]
): Promise<void> {
  await context.globalState.update(STORAGE_KEY, wishes);
}
```

`readWishes` возвращает сохранённый список, а если его ещё нет — пустой массив. `saveWishes` записывает обновлённый список.

## Основные команды

Команды регистрируются в функции `activate` с помощью `vscode.commands.registerCommand`.

### 1. Добавление желания — `Wishlist: Add item`

Сначала через `showInputBox` запрашивается название. Пустое название не добавляется. Затем пользователь вводит цену. Проверка не разрешает пустое значение, текст вместо числа и отрицательную цену.

```ts
validateInput: value => {
  const price = Number(value);
  if (value.trim() !== '' && Number.isFinite(price) && price >= 0) {
    return undefined;
  }
  return 'Введите число не меньше нуля';
}
```

Приоритет выбирается через `showQuickPick`: высокий — `1`, средний — `2`, низкий — `3`. После этого запись добавляется в массив и сохраняется:

```ts
wishes.push({
  name: name.trim(),
  price: Number(priceText),
  priority: priorityChoice.priority
});
await saveWishes(context, wishes);
```

Например, можно добавить «Наушники» с ценой `2500` и высоким приоритетом.

### 2. Просмотр желаний — `Wishlist: Show items`

Команда читает список и сортирует его по возрастанию значения `priority`: сначала отображаются желания с приоритетом `1`, затем `2` и `3`.

```ts
const wishes = [...readWishes(context)];
wishes.sort((first, second) => first.priority - second.priority);
```

Для отображения используется `showQuickPick`. Количество звёзд зависит от приоритета, а рядом показываются цена и номер приоритета:

```ts
const items = wishes.map(wish => ({
  label: `${'★'.repeat(4 - wish.priority)}${'☆'.repeat(wish.priority - 1)}  ${wish.name}`,
  description: `Цена: ${wish.price}; приоритет: ${wish.priority}`
}));
```

Если список пуст, появляется сообщение `Список желаний пуст.`

### 3. Удаление желания — `Wishlist: Remove item`

Команда формирует варианты для `showQuickPick`. Для каждого варианта сохраняется индекс исходной записи. После выбора элемент удаляется методом `splice`, а новый список записывается в хранилище.

```ts
wishes.splice(selected.index, 1);
await saveWishes(context, wishes);
```

Например, так можно удалить из списка вещь, которую уже купили. Если список пуст, команда выводит соответствующее сообщение.

### 4. Подсчёт стоимости — `Wishlist: Show total`

Команда проходит по всем желаниям и складывает значения `price`:

```ts
let total = 0;

for (const wish of wishes) {
  total = total + wish.price;
}
```

Результат показывается через `showInformationMessage` с двумя знаками после запятой:

```ts
vscode.window.showInformationMessage(
  `Общая стоимость: ${total.toFixed(2)}`
);
```

Например, если в списке есть желания стоимостью `2500` и `1200`, общая сумма составит `3700.00`.

## Запуск проекта

Установить зависимости и выполнить сборку:

`npm install`
`npm run compile`

Для запуска расширения в режиме разработки используется `Run and Debug` или клавиша `F5`. Команды можно вызвать через палитру команд Visual Studio Code.

## Сведения о проекте

- Название: Wishlist Helper
- Автор: Головкина Марьяна Владимировна
- Группа: М3106

