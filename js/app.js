const form = document.querySelector('#add-transaction form');
const card = document.querySelector('#summary-balance');
const dateInput = document.querySelector('#transaction-date');
const amountInput = document.querySelector('#transaction-amount');
const amountError = document.querySelector('#amount-error');
 
const states = {
    good: { emoji: '😄', text: 'Усе під контролем' },
    warn: { emoji: '😐', text: 'Витрати зростають' },
    bad: { emoji: '☠️', text: 'Перевитрата' }
};
 
// Оновлює картку балансу (емодзі, статус, смугу) за даними масиву operations
function updateBalance() {
    const { balance, income, expense } = calculateTotals(operations);
 
    let percent = 100;
    if (income > 0) percent = (balance / income) * 100;
    else if (expense > 0) percent = -1;
 
    let state = 'good';
    if (percent < 15) state = 'bad';
    else if (percent <= 50) state = 'warn';
 
    card.dataset.state = state;
    card.querySelector('.balance__mood').textContent = states[state].emoji;
    card.querySelector('.balance__status').textContent = states[state].text;
    card.querySelector('.balance__bar span').style.width = Math.max(0, Math.min(100, percent)) + '%';
    card.querySelector('.balance__spent').innerHTML =
        `Витрачено <strong>${expense.toFixed(2)}</strong> із <strong>${income.toFixed(2)}</strong> грн`;
}
 
// Повертає ключ категорії зі списку відомих; для власної назви лишає введений текст
function resolveCategory(text) {
    const lower = text.toLowerCase();
    const key = Object.keys(categoryNames).find(k => categoryNames[k].toLowerCase() === lower);
    return key || text;
}
 
// Живе повідомлення про помилку: нуль або від'ємна сума блокує надсилання форми
amountInput.addEventListener('input', () => {
    const invalid = amountInput.value !== '' && Number(amountInput.value) <= 0;
    const message = invalid ? 'Сума має бути більшою за нуль' : '';
 
    amountInput.setCustomValidity(message);
    amountError.textContent = message;
    amountInput.classList.toggle('invalid', invalid);
});
 
// Додає операцію без перезавантаження сторінки, перемальовує список і баланс
form.addEventListener('submit', event => {
    event.preventDefault();
 
    const name = form.elements.name.value.trim();
    const amount = Number(form.elements.amount.value);
    const type = form.elements.type.value;
    const category = resolveCategory(form.elements.category.value.trim());
    const date = form.elements.date.value;
    if (!name || !category || amount <= 0) return;
 
    operations.unshift({ name, category, date, amount, type });
 
    renderOperations(operations);
    updateBalance();
    form.reset();
    dateInput.valueAsDate = new Date();
});
 
dateInput.valueAsDate = new Date();
updateBalance();
