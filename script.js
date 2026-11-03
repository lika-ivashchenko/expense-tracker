console.log('script.js підключено');
 
// Статична заглушка з практикуму 2 більше не потрібна: список будується з масиву
document.querySelector('#static-example').remove();
 
// Дані: масив операцій трекера витрат (type — 'дохід' або 'витрата')
const operations = [
    { name: 'Зарплата', category: 'income', date: '2026-09-15', amount: 35000, type: 'дохід' },
    { name: 'Покупка продуктів', category: 'food', date: '2026-09-14', amount: 530, type: 'витрата' },
    { name: 'Проїзд у транспорті', category: 'transport', date: '2026-09-14', amount: 30, type: 'витрата' },
    { name: 'Квиток у кіно', category: 'entertainment', date: '2026-09-13', amount: 200, type: 'витрата' },
    { name: 'Купівля вітамінів', category: 'health', date: '2026-09-12', amount: 470, type: 'витрата' }
];
 
const categoryNames = {
    food: 'Їжа та продукти',
    transport: 'Транспорт',
    entertainment: 'Розваги та відпочинок',
    health: "Здоров'я та аптека",
    shopping: 'Одяг та шопінг',
    housing: 'Комунальні / Житло',
    other: 'Інше',
    income: 'Дохід'
};
 
const listContainer = document.querySelector('#transactions-list');
const balanceOutput = document.querySelector('#balance');
 
// Відсоток частини від цілого, округлений до цілого числа
const toPercent = (part, total) => Math.round(part / total * 100);
 
// Підсумовує баланс циклом for: дохід додає, витрата віднімає
function calculateTotals(items) {
    let balance = 0;
    let income = 0;
    let expense = 0;
 
    for (let i = 0; i < items.length; i++) {
        if (items[i].type === 'дохід') {
            balance += items[i].amount;
            income += items[i].amount;
        } else {
            balance -= items[i].amount;
            expense += items[i].amount;
        }
    }
 
    return { balance, income, expense };
}
 
// Перетворює дату з формату ISO (2026-09-15) на ДД.ММ.РРРР
function formatDate(iso) {
    const [year, month, day] = iso.split('-');
    return `${day}.${month}.${year}`;
}
 
// Будує один елемент списку; клас income/expense залежить від типу операції
function createOperationItem(item) {
    const isIncome = item.type === 'дохід';
 
    const li = document.createElement('li');
    li.classList.add('transaction', isIncome ? 'income' : 'expense');
    li.dataset.amount = isIncome ? item.amount : -item.amount;
 
    const title = document.createElement('h3');
    title.className = 'transaction__name';
    title.textContent = item.name;
 
    const categoryWrap = document.createElement('p');
    categoryWrap.className = 'transaction__category';
    const badge = document.createElement('span');
    const categoryKey = Object.hasOwn(categoryNames, item.category) ? item.category : 'other';
    badge.classList.add('cat', `cat--${categoryKey}`);
    badge.textContent = categoryNames[item.category] ?? item.category;
    categoryWrap.append(badge);
 
    const time = document.createElement('time');
    time.className = 'transaction__date';
    time.dateTime = item.date;
    time.textContent = formatDate(item.date);
 
    const amount = document.createElement('span');
    amount.classList.add('amount', isIncome ? 'amount--income' : 'amount--expense');
    amount.textContent = `${item.amount.toFixed(2)} грн (${item.type})`;
 
    li.append(title, categoryWrap, time, amount);
 
    if (item.note) {
        const note = document.createElement('p');
        note.className = 'transaction__note';
        note.textContent = item.note;
        li.append(note);
    }
 
    return li;
}
 
// Перемальовує весь список із масиву та оновлює підсумковий баланс
function renderOperations(items) {
    listContainer.innerHTML = '';
    items.forEach(item => listContainer.append(createOperationItem(item)));
    balanceOutput.textContent = `${calculateTotals(items).balance.toFixed(2)} грн`;
}
 
// Виводить кожну операцію в консоль, позначаючи її знаком (потрійний оператор)
function printOperations(items) {
    for (const item of items) {
        const sign = item.type === 'дохід' ? '+' : '-';
        console.log(`${sign}${item.amount} грн (${item.type})`);
    }
}
 
// Формує та виводить підсумковий звіт, класифікуючи баланс умовою if/else
function printReport(items) {
    const { balance, income, expense } = calculateTotals(items);
 
    console.log('Кількість операцій:', items.length);
    console.log(`Дохід: ${income} грн, витрати: ${expense} грн`);
    console.log(`Підсумковий баланс: ${balance} грн`);
 
    if (balance > 0) {
        console.log('Баланс додатний: бюджет у плюсі');
    } else if (balance === 0) {
        console.log('Баланс нульовий: доходи дорівнюють витратам');
    } else {
        console.log('Баланс від’ємний: витрати перевищують доходи');
    }
 
    console.log(`Витрати становлять ${toPercent(expense, income)}% від доходів`);
}
 
renderOperations(operations);
printOperations(operations);
printReport(operations);
 