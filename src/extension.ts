import * as vscode from 'vscode';

// Одно желание: название, цена и приоритет.
interface Wish {
  name: string;
  price: number;
  priority: number;
}

// Имя, по которому список хранится в VS Code.
const STORAGE_KEY = 'wishlist.items';

/** Получает сохранённый список или возвращает пустой массив, если список ещё не создан. */
function readWishes(context: vscode.ExtensionContext): Wish[] {
  return context.globalState.get<Wish[]>(STORAGE_KEY, []);
}

/** Сохраняет переданный список в постоянном хранилище расширения VS Code. */
async function saveWishes(context: vscode.ExtensionContext, wishes: Wish[]): Promise<void> {
  await context.globalState.update(STORAGE_KEY, wishes);
}

/** Регистрирует команды плагина при его запуске в Visual Studio Code. */
export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    // Команда добавляет желание после ввода названия, цены и приоритета.
    vscode.commands.registerCommand('wishlist.add', async () => {
      const name = await vscode.window.showInputBox({
        prompt: 'Что хотите добавить?',
        placeHolder: 'Например: наушники'
      });
      if (!name || !name.trim()) return;

      const priceText = await vscode.window.showInputBox({
        prompt: 'Введите цену числом',
        placeHolder: 'Например: 2500',
        validateInput: value => {
          const price = Number(value);
          if (value.trim() !== '' && Number.isFinite(price) && price >= 0) {
            return undefined;
          }
          return 'Введите число не меньше нуля';
        }
      });
      if (priceText === undefined) return;

      const priorityOptions = [
        { label: 'Высокий приоритет', priority: 1 },
        { label: 'Средний приоритет', priority: 2 },
        { label: 'Низкий приоритет', priority: 3 }
      ];
      const priorityChoice = await vscode.window.showQuickPick(priorityOptions, {
        placeHolder: 'Выберите приоритет'
      });
      if (!priorityChoice) return;

      const wishes = readWishes(context);
      wishes.push({
        name: name.trim(),
        price: Number(priceText),
        priority: priorityChoice.priority
      });
      await saveWishes(context, wishes);
      vscode.window.showInformationMessage(`Добавлено желание «${name.trim()}».`);
    }),

    // Команда показывает желания, отсортированные по приоритету.
    vscode.commands.registerCommand('wishlist.show', async () => {
      const wishes = [...readWishes(context)];
      wishes.sort((first, second) => first.priority - second.priority);

      if (wishes.length === 0) {
        vscode.window.showInformationMessage('Список желаний пуст.');
        return;
      }

      const items = wishes.map(wish => ({
        label: `${'★'.repeat(4 - wish.priority)}${'☆'.repeat(wish.priority - 1)}  ${wish.name}`,
        description: `Цена: ${wish.price}; приоритет: ${wish.priority}`
      }));
      await vscode.window.showQuickPick(items, { placeHolder: 'Желания по приоритету' });
    }),

    // Команда удаляет выбранное желание и сохраняет новый список.
    vscode.commands.registerCommand('wishlist.remove', async () => {
      const wishes = readWishes(context);
      if (wishes.length === 0) {
        vscode.window.showInformationMessage('Список желаний пуст.');
        return;
      }

      const choices = wishes.map((wish, index) => ({
        label: wish.name,
        description: `Цена: ${wish.price}; приоритет: ${wish.priority}`,
        index: index
      }));
      const selected = await vscode.window.showQuickPick(choices, {
        placeHolder: 'Выберите желание для удаления'
      });
      if (!selected) return;

      wishes.splice(selected.index, 1);
      await saveWishes(context, wishes);
      vscode.window.showInformationMessage('Желание удалено.');
    }),

    // Команда складывает цены всех желаний и показывает сумму.
    vscode.commands.registerCommand('wishlist.total', () => {
      const wishes = readWishes(context);
      let total = 0;

      for (const wish of wishes) {
        total = total + wish.price;
      }

      vscode.window.showInformationMessage(`Общая стоимость: ${total.toFixed(2)}`);
    })
  );
}

/** Завершает работу плагина; освобождать дополнительные ресурсы не требуется. */
export function deactivate(): void {}
